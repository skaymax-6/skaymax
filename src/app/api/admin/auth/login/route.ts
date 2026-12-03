import { sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { hasAdminOrStaffRole } from "@/features/auth/server";
import { getAuth } from "@/server/auth";
import { db, users } from "@/server/db";
import {
  checkStrictRateLimit,
  clearAuthFailures,
  getAuthLockoutSeconds,
  recordAuthFailure,
} from "@/server/redis/rate-limit";
import {
  adminLoginSchema,
  applyNoStoreSecurityHeaders,
  forwardAuthCookies,
  getRequestClientIp,
  sleepMs,
  verifySameOriginRequest,
} from "@/server/services/admin-auth";

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "অনুমোদিত অরিজিন থেকে অনুরোধ করুন।" }, { status: 403 })
    );
  }

  const ip = getRequestClientIp(request);
  const ipLock = await getAuthLockoutSeconds("admin-login-ip", ip);
  if (ipLock > 0) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: "অতিরিক্ত ভুল চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে।", retryAfterSeconds: ipLock },
        { status: 429, headers: { "Retry-After": String(ipLock) } }
      )
    );
  }

  const ipRate = await checkStrictRateLimit("admin-login-ip", ip, 12, 900);
  if (!ipRate.allowed) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: "অল্প সময়ে অনেকগুলো অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।", retryAfterSeconds: ipRate.retryAfterSeconds },
        { status: 429, headers: { "Retry-After": String(ipRate.retryAfterSeconds) } }
      )
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "অবৈধ JSON ডেটা।" }, { status: 400 })
    );
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "সঠিক ইমেইল ও পাসওয়ার্ড দিন।" },
        { status: 400 }
      )
    );
  }

  const { email, password } = parsed.data;
  const acctLock = await getAuthLockoutSeconds("admin-login-acct", email);
  if (acctLock > 0) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: "বারবার ভুল পাসওয়ার্ডের কারণে অ্যাকাউন্টটি সাময়িকভাবে লক করা হয়েছে।", retryAfterSeconds: acctLock },
        { status: 429, headers: { "Retry-After": String(acctLock) } }
      )
    );
  }

  try {
    const [existingUser] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      })
      .from(users)
      .where(sql`lower(${users.email}) = ${email}`)
      .limit(1);

    if (!existingUser || !existingUser.email || !hasAdminOrStaffRole(existingUser.role)) {
      await Promise.all([
        recordAuthFailure("admin-login-acct", email, 6, 900, 900),
        recordAuthFailure("admin-login-ip", ip, 12, 900, 900),
        sleepMs(250),
      ]);
      return applyNoStoreSecurityHeaders(
        NextResponse.json({ error: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" }, { status: 401 })
      );
    }

    const authRes = await getAuth().api.signInEmail({
      body: {
        email: existingUser.email,
        password,
      },
      headers: request.headers,
      asResponse: true,
    });

    if (!authRes.ok) {
      const [acctFail, ipFail] = await Promise.all([
        recordAuthFailure("admin-login-acct", email, 6, 900, 900),
        recordAuthFailure("admin-login-ip", ip, 12, 900, 900),
        sleepMs(250),
      ]);
      console.warn(`[Security] Failed admin login for ${email} from IP=${ip}`);

      const lockSec = Math.max(acctFail.retryAfterSeconds, ipFail.retryAfterSeconds);
      if (acctFail.locked || ipFail.locked) {
        return applyNoStoreSecurityHeaders(
          NextResponse.json(
            { error: "বারবার ভুল পাসওয়ার্ডের কারণে সাময়িকভাবে লক করা হয়েছে।", retryAfterSeconds: lockSec },
            { status: 429, headers: { "Retry-After": String(lockSec) } }
          )
        );
      }

      return applyNoStoreSecurityHeaders(
        NextResponse.json({ error: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" }, { status: 401 })
      );
    }

    const authPayload = (await authRes.json().catch(() => null)) as {
      twoFactorRedirect?: boolean;
    } | null;

    await Promise.all([
      clearAuthFailures("admin-login-acct", email),
      clearAuthFailures("admin-login-ip", ip),
    ]);

    console.info(`[Security] Admin login (${existingUser.role}): ${email} from IP=${ip}`);

    const response = NextResponse.json({
      ok: true,
      twoFactorRedirect: Boolean(authPayload?.twoFactorRedirect),
      user: {
        name: existingUser.name,
        email: existingUser.email,
        role: existingUser.role,
      },
    });
    forwardAuthCookies(authRes, response);
    return applyNoStoreSecurityHeaders(response);
  } catch (err) {
    console.error("[API POST /api/admin/auth/login] Failed:", err);
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "লগইন প্রক্রিয়া সম্পন্ন করা যায়নি।" }, { status: 503 })
    );
  }
}

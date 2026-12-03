import { eq, or, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "better-auth/crypto";
import { getAuth } from "@/server/auth";
import { accounts, db, users } from "@/server/db";
import {
  checkStrictRateLimit,
  clearAuthFailures,
  getAuthLockoutSeconds,
  recordAuthFailure,
} from "@/server/redis/rate-limit";
import {
  adminRegisterSchema,
  applyNoStoreSecurityHeaders,
  forwardAuthCookies,
  getRequestClientIp,
  sleepMs,
  verifyAdminMasterKey,
  verifySameOriginRequest,
} from "@/server/services/admin-auth";

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "অনুমোদিত অরিজিন থেকে অনুরোধ করুন।" }, { status: 403 })
    );
  }

  const ip = getRequestClientIp(request);

  const [ipLock, globalLock] = await Promise.all([
    getAuthLockoutSeconds("admin-master", ip),
    getAuthLockoutSeconds("admin-master", "global"),
  ]);
  const activeLock = Math.max(ipLock, globalLock);
  if (activeLock > 0) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        {
          error: "অতিরিক্ত ভুল মাস্টার কী চেষ্টার কারণে রেজিস্ট্রেশন সাময়িকভাবে বন্ধ আছে।",
          retryAfterSeconds: activeLock,
        },
        { status: 429, headers: { "Retry-After": String(activeLock) } }
      )
    );
  }

  const ipRate = await checkStrictRateLimit("admin-reg-ip", ip, 6, 900);
  if (!ipRate.allowed) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        {
          error: "অল্প সময়ে অনেকবার রেজিস্ট্রেশন চেষ্টা করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।",
          retryAfterSeconds: ipRate.retryAfterSeconds,
        },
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

  const parsed = adminRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "অনুগ্রহ করে সব তথ্য সঠিকভাবে পূরণ করুন।" },
        { status: 400 }
      )
    );
  }

  const { name, email, phone, password, masterKey } = parsed.data;
  const masterCheck = verifyAdminMasterKey(masterKey);
  if (!masterCheck.configured) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: "সার্ভারে ADMIN_MASTER_KEY কনফিগার করা নেই।" },
        { status: 503 }
      )
    );
  }

  if (!masterCheck.valid) {
    const [ipFail, globalFail] = await Promise.all([
      recordAuthFailure("admin-master", ip, 5, 1800, 1800),
      recordAuthFailure("admin-master", "global", 15, 1800, 1800),
      sleepMs(300),
    ]);
    console.warn(`[Security] Invalid ADMIN_MASTER_KEY attempt for ${email} from IP=${ip}`);

    const lockSec = Math.max(ipFail.retryAfterSeconds, globalFail.retryAfterSeconds);
    if (ipFail.locked || globalFail.locked) {
      return applyNoStoreSecurityHeaders(
        NextResponse.json(
          {
            error: "বারবার ভুল মাস্টার কী দেওয়ায় রেজিস্ট্রেশন সাময়িকভাবে লক করা হয়েছে।",
            retryAfterSeconds: lockSec,
          },
          { status: 429, headers: { "Retry-After": String(lockSec) } }
        )
      );
    }

    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: "মাস্টার কী সঠিক নয়। সঠিক মাস্টার কী দিয়ে চেষ্টা করুন।" },
        { status: 403 }
      )
    );
  }

  try {
    const passwordHash = await hashPassword(password);

    const createdResult = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: users.id })
        .from(users)
        .where(or(sql`lower(${users.email}) = ${email}`, eq(users.phone, phone)))
        .limit(1);

      if (existing) {
        return { conflict: true as const };
      }

      const [insertedUser] = await tx
        .insert(users)
        .values({
          name,
          email,
          emailVerified: true,
          phone,
          phoneVerified: true,
          role: "admin",
        })
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
        });

      await tx.insert(accounts).values({
        accountId: insertedUser.id,
        providerId: "credential",
        userId: insertedUser.id,
        password: passwordHash,
      });

      return { conflict: false as const, user: insertedUser };
    });

    if (createdResult.conflict) {
      return applyNoStoreSecurityHeaders(
        NextResponse.json(
          { error: "এই ইমেইল বা মোবাইল নম্বর দিয়ে আগেই অ্যাকাউন্ট তৈরি করা আছে।" },
          { status: 409 }
        )
      );
    }

    await clearAuthFailures("admin-master", ip);
    console.info(`[Security] Admin registered via Master Key: ${email} from IP=${ip}`);

    const authRes = await getAuth().api.signInEmail({
      body: { email, password },
      headers: request.headers,
      asResponse: true,
    });

    const response = NextResponse.json(
      {
        ok: true,
        user: {
          name: createdResult.user.name,
          email: createdResult.user.email,
          role: createdResult.user.role,
        },
      },
      { status: 201 }
    );
    if (authRes.ok) {
      forwardAuthCookies(authRes, response);
    }
    return applyNoStoreSecurityHeaders(response);
  } catch (err) {
    console.error("[API POST /api/admin/auth/register] Failed:", err);
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "অ্যাডমিন রেজিস্ট্রেশন সম্পন্ন করা যায়নি।" }, { status: 500 })
    );
  }
}

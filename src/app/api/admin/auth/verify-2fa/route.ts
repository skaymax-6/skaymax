import { NextRequest, NextResponse } from "next/server";
import { getAuth } from "@/server/auth";
import {
  checkStrictRateLimit,
  getAuthLockoutSeconds,
  recordAuthFailure,
  clearAuthFailures,
} from "@/server/redis/rate-limit";
import {
  adminVerifyTotpSchema,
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
  const ipLock = await getAuthLockoutSeconds("admin-2fa-ip", ip);
  if (ipLock > 0) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: "অতিরিক্ত ভুল 2FA কোডের কারণে সাময়িকভাবে ব্লক করা হয়েছে।", retryAfterSeconds: ipLock },
        { status: 429, headers: { "Retry-After": String(ipLock) } }
      )
    );
  }

  const ipRate = await checkStrictRateLimit("admin-2fa-ip", ip, 8, 600);
  if (!ipRate.allowed) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: "অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।", retryAfterSeconds: ipRate.retryAfterSeconds },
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

  const parsed = adminVerifyTotpSchema.safeParse(body);
  if (!parsed.success) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "সঠিক ৬-অঙ্কের কোড দিন।" },
        { status: 400 }
      )
    );
  }

  try {
    const authRes = await getAuth().api.verifyTOTP({
      body: { code: parsed.data.code },
      headers: request.headers,
      asResponse: true,
    });

    if (!authRes.ok) {
      const fail = await recordAuthFailure("admin-2fa-ip", ip, 5, 600, 900);
      await sleepMs(250);
      if (fail.locked) {
        return applyNoStoreSecurityHeaders(
          NextResponse.json(
            { error: "বারবার ভুল 2FA কোডের কারণে সাময়িকভাবে লক করা হয়েছে।", retryAfterSeconds: fail.retryAfterSeconds },
            { status: 429, headers: { "Retry-After": String(fail.retryAfterSeconds) } }
          )
        );
      }
      return applyNoStoreSecurityHeaders(
        NextResponse.json({ error: "2FA কোডটি সঠিক নয়।" }, { status: 401 })
      );
    }

    await clearAuthFailures("admin-2fa-ip", ip);
    const response = NextResponse.json({ ok: true });
    forwardAuthCookies(authRes, response);
    return applyNoStoreSecurityHeaders(response);
  } catch (err) {
    console.error("[API POST /api/admin/auth/verify-2fa] Failed:", err);
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "2FA যাচাই করা যায়নি।" }, { status: 503 })
    );
  }
}

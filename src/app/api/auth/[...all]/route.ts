import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { getAuth } from "@/server/auth";
import { checkStrictRateLimit, getAuthLockoutSeconds } from "@/server/redis/rate-limit";
import {
  applyNoStoreSecurityHeaders,
  getRequestClientIp,
  verifySameOriginRequest,
} from "@/server/services/admin-auth";

export async function GET(request: Request) {
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request) {
  const pathname = new URL(request.url).pathname.toLowerCase();

  if (pathname.includes("/sign-up")) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json(
        { error: "পাবলিক সাইন-আপ অনুমোদিত নয়।" },
        { status: 403 }
      )
    );
  }

  if (pathname.includes("/sign-in") || pathname.includes("/two-factor")) {
    if (!verifySameOriginRequest(request)) {
      return applyNoStoreSecurityHeaders(
        NextResponse.json({ error: "অনুমোদিত অরিজিন থেকে অনুরোধ করুন।" }, { status: 403 })
      );
    }

    const ip = getRequestClientIp(request);
    const lock = await getAuthLockoutSeconds("better-auth-ip", ip);
    if (lock > 0) {
      return applyNoStoreSecurityHeaders(
        NextResponse.json(
          { error: "অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে।", retryAfterSeconds: lock },
          { status: 429, headers: { "Retry-After": String(lock) } }
        )
      );
    }

    const rl = await checkStrictRateLimit("better-auth-ip", ip, 15, 900);
    if (!rl.allowed) {
      return applyNoStoreSecurityHeaders(
        NextResponse.json(
          { error: "অল্প সময়ে অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।", retryAfterSeconds: rl.retryAfterSeconds },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
        )
      );
    }
  }

  return toNextJsHandler(getAuth()).POST(request);
}

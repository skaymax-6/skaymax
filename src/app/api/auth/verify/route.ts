import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { bdPhoneSchema } from "@/lib/validation";
import { checkRateLimit } from "@/server/redis/rate-limit";
import {
  CUSTOMER_SESSION_COOKIE,
  isPhoneOtpEnabled,
  OtpError,
  verifyPhoneOtpAndCreateSession,
} from "@/server/services/otp";

const verifySchema = z.object({
  phone: bdPhoneSchema,
  code: z.string().trim().regex(/^\d{6}$/, "৬-অঙ্কের OTP কোড দিন।"),
  name: z.string().trim().min(2).max(120).optional(),
});

export async function POST(request: NextRequest) {
  if (!isPhoneOtpEnabled()) {
    return NextResponse.json(
      {
        error: "ফোন OTP লগইন আপাতত বন্ধ আছে। গেস্ট চেকআউট ব্যবহার করে সরাসরি অর্ডার করুন।",
        disabled: true,
      },
      { status: 403 }
    );
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const rl = await checkRateLimit("otp-verify", ip, 15, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।" },
      { status: 400 }
    );
  }

  try {
    const result = await verifyPhoneOtpAndCreateSession(
      parsed.data.phone,
      parsed.data.code,
      parsed.data.name
    );

    const response = NextResponse.json({ user: result.user });
    response.cookies.set(CUSTOMER_SESSION_COOKIE, result.signedCookieValue, {
      httpOnly: true,
      sameSite: "lax",
      secure: (process.env.SITE_URL ?? "").startsWith("https://"),
      expires: result.expiresAt,
      path: "/",
    });
    return response;
  } catch (err) {
    if (err instanceof OtpError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[API POST /api/auth/verify] Failed:", err);
    return NextResponse.json({ error: "OTP যাচাই করা যায়নি।" }, { status: 503 });
  }
}

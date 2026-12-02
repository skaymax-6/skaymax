import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { bdPhoneSchema } from "@/lib/validation";
import { checkRateLimit } from "@/server/redis/rate-limit";
import { isPhoneOtpEnabled, OtpError, requestPhoneOtp } from "@/server/services/otp";

const otpRequestSchema = z.object({
  phone: bdPhoneSchema,
});

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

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

  const ip = getClientIp(request);
  const rlIp = await checkRateLimit("otp-ip", ip, 10, 600);
  if (!rlIp.allowed) {
    return NextResponse.json(
      { error: "অনেকগুলো OTP অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।" },
      { status: 429, headers: { "Retry-After": String(rlIp.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = otpRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "সঠিক মোবাইল নম্বর দিন।" },
      { status: 400 }
    );
  }

  const rlPhone = await checkRateLimit("otp-phone", parsed.data.phone, 5, 600);
  if (!rlPhone.allowed) {
    return NextResponse.json(
      { error: "এই নম্বরে একটু পরে আবার OTP চেষ্টা করুন।" },
      { status: 429, headers: { "Retry-After": String(rlPhone.retryAfterSeconds) } }
    );
  }

  try {
    const result = await requestPhoneOtp(parsed.data.phone);
    return NextResponse.json({
      sent: true,
      expiresInSeconds: result.expiresInSeconds,
    });
  } catch (err) {
    if (err instanceof OtpError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[API POST /api/auth/otp] Failed:", err);
    return NextResponse.json({ error: "OTP পাঠানো যায়নি।" }, { status: 503 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { trackOrderSchema } from "@/lib/validation";
import { checkRateLimit } from "@/server/redis/rate-limit";
import { trackOrderByNoAndPhone } from "@/server/services/orders";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit("track", ip, 25, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "অনেকগুলো ট্র্যাক অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "অবৈধ JSON অনুরোধ।" }, { status: 400 });
  }

  const parsed = trackOrderSchema.safeParse(body);
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message ?? "অর্ডার নম্বর ও মোবাইল নম্বর দিন।";
    return NextResponse.json(
      { error: firstMsg, details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const order = await trackOrderByNoAndPhone(parsed.data);
    if (!order) {
      return NextResponse.json(
        { error: "এই অর্ডার নম্বর ও মোবাইল নম্বরে কোনো অর্ডার পাওয়া যায়নি।" },
        { status: 404 }
      );
    }
    return NextResponse.json({ order });
  } catch (err) {
    console.error("[API POST /api/orders/track] Failed:", err);
    return NextResponse.json(
      { error: "অর্ডার তথ্য যাচাই করা যায়নি।" },
      { status: 503 }
    );
  }
}

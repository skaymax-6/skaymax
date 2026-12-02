import { NextRequest, NextResponse } from "next/server";
import { createOrderSchema } from "@/lib/validation";
import { checkRateLimit } from "@/server/redis/rate-limit";
import { createOrderAtomic, OrderError } from "@/server/services/orders";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit("orders", ip, 12, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "অনেকগুলো অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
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

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message ?? "অনুগ্রহ করে সঠিক তথ্য দিন।";
    return NextResponse.json(
      { error: firstMsg, details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const order = await createOrderAtomic(parsed.data, null);
    return NextResponse.json(
      { order },
      { status: order.replayed ? 200 : 201 }
    );
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    console.error("[API POST /api/orders] Failed:", err);
    return NextResponse.json(
      { error: "অর্ডার সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।" },
      { status: 503 }
    );
  }
}

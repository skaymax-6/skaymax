import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PRODUCT_SIZES } from "@/lib/config/business";
import { bdPhoneSchema } from "@/lib/validation";
import { db, products, stockAlerts } from "@/server/db";
import { checkRateLimit } from "@/server/redis/rate-limit";

const stockAlertSchema = z.object({
  productId: z.string().uuid("সঠিক পণ্য নির্বাচন করুন।"),
  size: z.enum(PRODUCT_SIZES),
  phone: bdPhoneSchema,
});

export async function POST(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const rl = await checkRateLimit("stock-alerts", ip, 12, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = stockAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।" },
      { status: 400 }
    );
  }

  try {
    const [prod] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, parsed.data.productId), eq(products.isActive, true)))
      .limit(1);

    if (!prod) {
      return NextResponse.json({ error: "পণ্যটি পাওয়া যায়নি।" }, { status: 404 });
    }

    await db
      .insert(stockAlerts)
      .values({
        productId: parsed.data.productId,
        size: parsed.data.size,
        phone: parsed.data.phone,
        status: "waiting",
      })
      .onConflictDoUpdate({
        target: [stockAlerts.productId, stockAlerts.size, stockAlerts.phone],
        set: {
          status: "waiting",
          notifiedAt: null,
        },
      });

    return NextResponse.json(
      {
        subscribed: true,
        message: "স্টকে আসামাত্রই আমরা আপনার নম্বরে জানিয়ে দেব।",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[API POST /api/stock-alerts] Failed:", err);
    return NextResponse.json({ error: "রিমাইন্ডার সেভ করা যায়নি।" }, { status: 503 });
  }
}

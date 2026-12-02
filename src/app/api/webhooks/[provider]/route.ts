import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db, orders } from "@/server/db";
import { updateOrderStatusWithRestock } from "@/server/services/orders";
import {
  mapProviderStatusToOrderStatus,
  verifyWebhookHmacSignature,
} from "@/server/services/webhook";

const webhookBodySchema = z.object({
  orderNo: z.coerce.number().int().positive(),
  status: z.string().trim().min(1),
  note: z.string().trim().max(300).optional(),
});

function getWebhookSecret(provider: string): string | null {
  const envKey = `WEBHOOK_SECRET_${provider.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`;
  return process.env[envKey] || process.env.WEBHOOK_SECRET || null;
}

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/webhooks/[provider]">
) {
  const { provider } = await context.params;
  const secret = getWebhookSecret(provider);
  if (!secret) {
    return NextResponse.json(
      { error: "Webhook secret is not configured for this provider." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature =
    request.headers.get("x-webhook-signature") ??
    request.headers.get("x-signature");

  if (!verifyWebhookHmacSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = webhookBodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }

  const mappedStatus = mapProviderStatusToOrderStatus(parsed.data.status);
  if (!mappedStatus) {
    return NextResponse.json({ ignored: true, reason: "Unmapped status" });
  }

  try {
    const [orderRow] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.orderNo, parsed.data.orderNo))
      .limit(1);

    if (!orderRow) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const result = await updateOrderStatusWithRestock(
      orderRow.id,
      mappedStatus,
      parsed.data.note ?? `${provider} webhook: ${parsed.data.status}`
    );

    return NextResponse.json({
      ok: true,
      provider,
      orderNo: parsed.data.orderNo,
      status: result.status,
      restocked: result.restocked,
    });
  } catch (err) {
    console.error(`[Webhook ${provider}] Failed:`, err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}

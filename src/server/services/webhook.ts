import crypto from "node:crypto";
import type { OrderStatus } from "@/lib/config/business";

export function verifyWebhookHmacSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;
  const cleaned = signatureHeader.replace(/^sha256=/i, "").trim();
  if (!cleaned) return false;

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const provided = Buffer.from(cleaned, "utf8");
  const expected = Buffer.from(expectedHex, "utf8");
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(provided, expected);
}

export function mapProviderStatusToOrderStatus(rawStatus: string): OrderStatus | null {
  const s = rawStatus.trim().toLowerCase();
  if (
    s === "delivered" ||
    s === "completed" ||
    s === "delivered_approval_pending" ||
    s === "partial_delivered" ||
    s === "partial_delivered_approval_pending"
  ) {
    return "delivered";
  }
  if (s === "shipped" || s === "in_transit" || s === "dispatched" || s === "in_review" || s === "hold") {
    return "shipped";
  }
  if (s === "packed") return "packed";
  if (s === "confirmed") return "confirmed";
  if (s === "returned" || s === "return") return "returned";
  if (s === "cancelled" || s === "canceled" || s === "cancelled_approval_pending") {
    return "cancelled";
  }
  return null;
}

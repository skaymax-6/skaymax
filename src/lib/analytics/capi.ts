import crypto from "node:crypto";

export interface MetaCapiPurchaseInput {
  orderId: string;
  orderNo: number;
  phone: string;
  totalBdt: number;
  siteUrl?: string;
}

function sha256Lower(value: string): string {
  return crypto.createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

/**
 * Builds and dispatches a server-side Meta Conversions API Purchase event when
 * a Meta Pixel ID (admin settings or env) and META_CAPI_ACCESS_TOKEN are set.
 */
export async function sendMetaCapiPurchase(input: MetaCapiPurchaseInput): Promise<boolean> {
  const { getAnalyticsSettings } = await import("@/features/analytics/queries");
  const analytics = await getAnalyticsSettings();
  const pixelId = analytics.metaPixelId.trim();
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN?.trim();
  if (!pixelId || !accessToken) {
    return false;
  }

  const internationalPhone = input.phone.startsWith("01")
    ? `88${input.phone}`
    : input.phone;

  const payload = {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(Date.now() / 1000),
        event_id: `order-${input.orderNo}`,
        action_source: "website",
        event_source_url: `${(input.siteUrl ?? process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "")}/checkout`,
        user_data: {
          ph: [sha256Lower(internationalPhone)],
          country: [sha256Lower("bd")],
        },
        custom_data: {
          currency: "BDT",
          value: input.totalBdt,
          order_id: String(input.orderNo),
        },
      },
    ],
  };

  const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Meta CAPI error ${res.status}: ${body.slice(0, 200)}`);
  }

  return true;
}

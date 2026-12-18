"use client";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export interface AnalyticsProductPayload {
  id: string;
  name: string;
  price: number;
  qty?: number;
  category?: string;
}

export function trackViewContent(product: AnalyticsProductPayload) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "view_item", {
    currency: "BDT",
    value: product.price,
    items: [
      {
        item_id: product.id,
        item_name: product.name,
        item_category: product.category,
        price: product.price,
      },
    ],
  });
  window.fbq?.("track", "ViewContent", {
    content_ids: [product.id],
    content_name: product.name,
    content_type: "product",
    currency: "BDT",
    value: product.price,
  });
}

export function trackAddToCart(product: AnalyticsProductPayload) {
  if (typeof window === "undefined") return;
  const qty = product.qty ?? 1;
  const value = product.price * qty;

  window.gtag?.("event", "add_to_cart", {
    currency: "BDT",
    value,
    items: [
      {
        item_id: product.id,
        item_name: product.name,
        price: product.price,
        quantity: qty,
      },
    ],
  });
  window.fbq?.("track", "AddToCart", {
    content_ids: [product.id],
    content_name: product.name,
    content_type: "product",
    currency: "BDT",
    value,
  });
}

export function trackInitiateCheckout(totalValue: number, itemCount: number) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "begin_checkout", {
    currency: "BDT",
    value: totalValue,
  });
  window.fbq?.("track", "InitiateCheckout", {
    currency: "BDT",
    value: totalValue,
    num_items: itemCount,
  });
}

export function purchaseEventId(orderNo: number): string {
  return `order-${orderNo}`;
}

export function trackPurchase(
  orderNo: number,
  totalValue: number,
  contentIds?: string[]
) {
  if (typeof window === "undefined") return;

  // Prevent duplicate Purchase hits for the same confirmed order in this tab.
  const dedupeKey = `skx_purchase_${orderNo}`;
  try {
    if (sessionStorage.getItem(dedupeKey)) return;
    sessionStorage.setItem(dedupeKey, "1");
  } catch {
    // Private mode / blocked storage — still fire once per call site.
  }

  const eventId = purchaseEventId(orderNo);
  const ids = (contentIds ?? []).filter(Boolean);

  window.gtag?.("event", "purchase", {
    transaction_id: String(orderNo),
    currency: "BDT",
    value: totalValue,
  });
  window.fbq?.(
    "track",
    "Purchase",
    {
      currency: "BDT",
      value: totalValue,
      order_id: String(orderNo),
      ...(ids.length > 0
        ? { content_ids: ids, content_type: "product" }
        : {}),
    },
    { eventID: eventId }
  );
}

import { and, asc, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { invalidateProductCache } from "@/features/catalog/queries";
import { resolveLiveDeliveryFee } from "@/features/cms/queries";
import { getLandingPageBySlug } from "@/features/landing-pages/queries";
import { resolveLandingOfferPrice } from "@/features/landing-pages/schema";
import type { OrderStatus } from "@/lib/config/business";
import { computeOrderTotals } from "@/lib/money";
import type { CreateOrderInput, TrackOrderInput } from "@/lib/validation";
import {
  db,
  orderEvents,
  orderItems,
  orders,
  products,
  variants,
} from "@/server/db";
import { getNotificationQueue } from "@/server/queue";

export class OrderError extends Error {
  constructor(
    public readonly code:
      | "OUT_OF_STOCK"
      | "VARIANT_NOT_FOUND"
      | "INVALID_STATUS_TRANSITION"
      | "ORDER_NOT_FOUND"
      | "CONFIG_MISSING",
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "OrderError";
  }
}

export interface CreatedOrderSummary {
  id: string;
  orderNo: number;
  status: OrderStatus;
  paymentMethod: string;
  customerName: string;
  phone: string;
  address: string;
  district: string;
  subtotal: number;
  deliveryFee: number;
  deliveryFeeConfigured: boolean;
  total: number;
  createdAt: string;
  items: Array<{
    variantId: string;
    nameSnapshot: string;
    sizeSnapshot: string;
    unitPrice: number;
    qty: number;
  }>;
  replayed: boolean;
}

export interface TrackedOrderView {
  orderNo: number;
  status: OrderStatus;
  customerName: string;
  district: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  courierProvider: string | null;
  courierTrackingCode: string | null;
  courierStatus: string | null;
  createdAt: string;
  items: Array<{
    nameSnapshot: string;
    sizeSnapshot: string;
    unitPrice: number;
    qty: number;
  }>;
  events: Array<{
    status: OrderStatus;
    note: string | null;
    createdAt: string;
  }>;
}

/**
 * Merges duplicate variantId entries in cart payload and sorts deterministically
 * to avoid row-lock deadlocks across concurrent transactions.
 */
export function normalizeOrderItemsInput(
  items: ReadonlyArray<{ variantId: string; qty: number }>
): Array<{ variantId: string; qty: number }> {
  const merged = new Map<string, number>();
  for (const item of items) {
    merged.set(item.variantId, (merged.get(item.variantId) ?? 0) + item.qty);
  }
  return Array.from(merged.entries())
    .map(([variantId, qty]) => ({ variantId, qty }))
    .sort((a, b) => a.variantId.localeCompare(b.variantId));
}

async function loadOrderSummaryById(
  orderId: string,
  replayed: boolean,
  deliveryFeeConfigured: boolean
): Promise<CreatedOrderSummary> {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) {
    throw new OrderError("ORDER_NOT_FOUND", 404, "অর্ডার পাওয়া যায়নি।");
  }

  const items = await db
    .select({
      variantId: orderItems.variantId,
      nameSnapshot: orderItems.nameSnapshot,
      sizeSnapshot: orderItems.sizeSnapshot,
      unitPrice: orderItems.unitPrice,
      qty: orderItems.qty,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return {
    id: order.id,
    orderNo: order.orderNo,
    status: order.status,
    paymentMethod: order.paymentMethod,
    customerName: order.customerName,
    phone: order.phone,
    address: order.address,
    district: order.district,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    deliveryFeeConfigured,
    total: order.total,
    createdAt: order.createdAt.toISOString(),
    items,
    replayed,
  };
}

/**
 * Creates a COD order inside a single PostgreSQL transaction:
 * 1. Idempotency check (returns existing order if idempotencyKey already exists).
 * 2. Atomic stock reduction per variant (`stock = stock - qty WHERE id = ? AND stock >= qty`).
 * 3. Server-side price & total calculation from DB values only.
 * 4. Insert order, order_items snapshots, and initial order_event; commit.
 * 5. Enqueue SMS and admin alert jobs outside the transaction.
 */
export async function createOrderAtomic(
  input: CreateOrderInput,
  userId: string | null = null
): Promise<CreatedOrderSummary> {
  let deliveryConfig: { amount: number; isConfigured: boolean };
  try {
    deliveryConfig = await resolveLiveDeliveryFee(input.district);
  } catch (err) {
    throw new OrderError("CONFIG_MISSING", 503, (err as Error).message);
  }

  const existingByKey = await db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.idempotencyKey, input.idempotencyKey))
    .limit(1);

  if (existingByKey.length > 0) {
    return loadOrderSummaryById(existingByKey[0].id, true, deliveryConfig.isConfigured);
  }

  const normalizedItems = normalizeOrderItemsInput(input.items);

  let landingCtx: {
    name: string;
    allowedProductIds: Set<string>;
    offers: import("@/features/landing-pages/schema").LandingProductOffer[];
  } | null = null;
  if (input.landingSlug) {
    const landing = await getLandingPageBySlug(input.landingSlug);
    if (!landing) {
      throw new OrderError(
        "VARIANT_NOT_FOUND",
        404,
        "ল্যান্ডিং পেজ পাওয়া যায়নি বা পাবলিশ করা নেই।"
      );
    }
    landingCtx = {
      name: landing.name,
      allowedProductIds: new Set(landing.productIds),
      offers: landing.content.productOffers ?? [],
    };
  }

  const createdOrder = await db.transaction(async (tx) => {
    const existingInTx = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.idempotencyKey, input.idempotencyKey))
      .limit(1);

    if (existingInTx.length > 0) {
      return { id: existingInTx[0].id, replayed: true as const };
    }

    const lineItemsToInsert: Array<{
      variantId: string;
      nameSnapshot: string;
      sizeSnapshot: string;
      unitPrice: number;
      qty: number;
    }> = [];

    for (const reqItem of normalizedItems) {
      const [variantMeta] = await tx
        .select({
          variantId: variants.id,
          productId: products.id,
          size: variants.size,
          stock: variants.stock,
          productNameBn: products.nameBn,
          price: products.price,
          isActive: products.isActive,
        })
        .from(variants)
        .innerJoin(products, eq(variants.productId, products.id))
        .where(eq(variants.id, reqItem.variantId))
        .limit(1);

      if (!variantMeta || !variantMeta.isActive) {
        throw new OrderError(
          "VARIANT_NOT_FOUND",
          404,
          "নির্বাচিত পণ্য বা সাইজ পাওয়া যায়নি।"
        );
      }

      let unitPrice = variantMeta.price;
      if (landingCtx) {
        if (!landingCtx.allowedProductIds.has(variantMeta.productId)) {
          throw new OrderError(
            "VARIANT_NOT_FOUND",
            400,
            "এই পণ্য এই ল্যান্ডিং অ্যাডে নেই।"
          );
        }
        unitPrice = resolveLandingOfferPrice(
          variantMeta.productId,
          variantMeta.price,
          landingCtx.offers
        ).price;
      }

      const [updatedVariant] = await tx
        .update(variants)
        .set({
          stock: sql`${variants.stock} - ${reqItem.qty}`,
        })
        .where(
          and(eq(variants.id, reqItem.variantId), gte(variants.stock, reqItem.qty))
        )
        .returning({ id: variants.id, stock: variants.stock });

      if (!updatedVariant) {
        throw new OrderError(
          "OUT_OF_STOCK",
          409,
          `${variantMeta.productNameBn} (সাইজ ${variantMeta.size}) পর্যাপ্ত স্টকে নেই।`
        );
      }

      lineItemsToInsert.push({
        variantId: variantMeta.variantId,
        nameSnapshot: variantMeta.productNameBn,
        sizeSnapshot: variantMeta.size,
        unitPrice,
        qty: reqItem.qty,
      });
    }

    const totals = computeOrderTotals(lineItemsToInsert, deliveryConfig.amount);

    const paymentMethod =
      input.orderChannel === "whatsapp"
        ? "whatsapp_cod"
        : input.orderChannel === "landing"
          ? "landing_cod"
          : "cod";

    const [insertedOrder] = await tx
      .insert(orders)
      .values({
        userId,
        customerName: input.customerName,
        phone: input.phone,
        address: input.address,
        district: input.district,
        status: "pending",
        paymentMethod,
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        total: totals.total,
        idempotencyKey: input.idempotencyKey,
      })
      .returning();

    await tx.insert(orderItems).values(
      lineItemsToInsert.map((item) => ({
        orderId: insertedOrder.id,
        variantId: item.variantId,
        nameSnapshot: item.nameSnapshot,
        sizeSnapshot: item.sizeSnapshot,
        unitPrice: item.unitPrice,
        qty: item.qty,
      }))
    );

    const channelPrefix =
      input.orderChannel === "whatsapp"
        ? "WhatsApp ডিরেক্ট অর্ডার গ্রহণ করা হয়েছে (COD)"
        : input.orderChannel === "landing"
          ? `অ্যাড ল্যান্ডিং অর্ডার (${landingCtx?.name ?? input.landingSlug}) — COD`
          : "অর্ডার গ্রহণ করা হয়েছে (COD)";
    const feeNote = deliveryConfig.isConfigured
      ? `${channelPrefix}।`
      : `${channelPrefix}; ডেলিভারি চার্জ কনফার্মেশনের সময় জানানো হবে।`;

    await tx.insert(orderEvents).values({
      orderId: insertedOrder.id,
      status: "pending",
      note: feeNote,
    });

    return {
      id: insertedOrder.id,
      orderNo: insertedOrder.orderNo,
      total: insertedOrder.total,
      replayed: false as const,
    };
  });

  const summary = await loadOrderSummaryById(
    createdOrder.id,
    createdOrder.replayed,
    deliveryConfig.isConfigured
  );

  if (!createdOrder.replayed) {
    void invalidateProductCache().catch(() => {});
    try {
      const queue = getNotificationQueue();
      await Promise.race([
        queue.addBulk([
          {
            name: "order_confirmation_sms",
            data: {
              type: "order_confirmation_sms",
              orderId: summary.id,
              orderNo: summary.orderNo,
              phone: summary.phone,
              customerName: summary.customerName,
              total: summary.total,
            },
          },
          {
            name: "admin_new_order_alert",
            data: {
              type: "admin_new_order_alert",
              orderId: summary.id,
              orderNo: summary.orderNo,
              total: summary.total,
              district: summary.district,
            },
          },
          {
            name: "meta_capi_purchase",
            data: {
              type: "meta_capi_purchase",
              orderId: summary.id,
              orderNo: summary.orderNo,
              phone: summary.phone,
              total: summary.total,
            },
            opts: {
              jobId: `meta-capi-purchase-${summary.orderNo}`,
            },
          },
        ]),
        new Promise<void>((resolve) => {
          setTimeout(resolve, 750);
        }),
      ]);
    } catch (err) {
      // Never fail a committed order because Redis/BullMQ queue is offline.
      console.warn("[Order] Failed to enqueue notification jobs:", (err as Error).message);
    }
  }

  return summary;
}

/**
 * Transitions an order status and keeps inventory synchronized:
 * - Transitioning to 'cancelled' or 'returned' restocks variants EXACTLY ONCE (`restocked_at IS NULL`).
 * - Transitioning back from 'cancelled'/'returned' to an active/completed status atomically
 *   re-deducts the ordered quantity from variants and clears `restocked_at`.
 */
export async function updateOrderStatusWithRestock(
  orderId: string,
  nextStatus: OrderStatus,
  note?: string
): Promise<{
  status: OrderStatus;
  restocked: boolean;
  deducted: boolean;
  balanceAdded: boolean;
}> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!existing) {
      throw new OrderError("ORDER_NOT_FOUND", 404, "অর্ডার পাওয়া যায়নি।");
    }

    let restocked = false;
    let deducted = false;
    const shouldRestock = nextStatus === "cancelled" || nextStatus === "returned";
    const balanceAdded = nextStatus === "delivered" && existing.status !== "delivered";

    if (shouldRestock && existing.restockedAt === null) {
      const [marked] = await tx
        .update(orders)
        .set({
          status: nextStatus,
          restockedAt: new Date(),
        })
        .where(and(eq(orders.id, orderId), isNull(orders.restockedAt)))
        .returning({ id: orders.id });

      if (marked) {
        const items = await tx
          .select({
            variantId: orderItems.variantId,
            qty: orderItems.qty,
          })
          .from(orderItems)
          .where(eq(orderItems.orderId, orderId));

        for (const item of items) {
          await tx
            .update(variants)
            .set({
              stock: sql`${variants.stock} + ${item.qty}`,
            })
            .where(eq(variants.id, item.variantId));
        }
        restocked = true;
      }
    } else if (!shouldRestock && existing.restockedAt !== null) {
      const items = await tx
        .select({
          variantId: orderItems.variantId,
          nameSnapshot: orderItems.nameSnapshot,
          sizeSnapshot: orderItems.sizeSnapshot,
          qty: orderItems.qty,
        })
        .from(orderItems)
        .where(eq(orderItems.orderId, orderId))
        .orderBy(asc(orderItems.variantId));

      for (const item of items) {
        const [updatedVariant] = await tx
          .update(variants)
          .set({
            stock: sql`${variants.stock} - ${item.qty}`,
          })
          .where(and(eq(variants.id, item.variantId), gte(variants.stock, item.qty)))
          .returning({ id: variants.id });

        if (!updatedVariant) {
          throw new OrderError(
            "OUT_OF_STOCK",
            409,
            `${item.nameSnapshot} (সাইজ ${item.sizeSnapshot}) পুনরায় কনফার্ম করার জন্য পর্যাপ্ত স্টক নেই।`
          );
        }
      }

      await tx
        .update(orders)
        .set({
          status: nextStatus,
          restockedAt: null,
        })
        .where(eq(orders.id, orderId));

      deducted = true;
    } else {
      await tx
        .update(orders)
        .set({ status: nextStatus })
        .where(eq(orders.id, orderId));
    }

    const defaultNote = restocked
      ? "অর্ডার বাতিল/রিটার্ন হওয়ায় স্টক পুনরায় যোগ করা হয়েছে।"
      : deducted
        ? "অর্ডার পুনরায় সক্রিয় হওয়ায় স্টক থেকে কমানো হয়েছে।"
        : balanceAdded
          ? "অর্ডার সম্পন্ন (Delivered) ও অর্ডার ব্যালেন্সে যোগ হয়েছে।"
          : null;

    await tx.insert(orderEvents).values({
      orderId,
      status: nextStatus,
      note: note || defaultNote,
    });

    return { status: nextStatus, restocked, deducted, balanceAdded };
  });
}

/**
 * Looks up a public order status by order number + normalized BD phone.
 */
export async function trackOrderByNoAndPhone(
  input: TrackOrderInput
): Promise<TrackedOrderView | null> {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.orderNo, input.orderNo), eq(orders.phone, input.phone)))
    .orderBy(desc(orders.createdAt))
    .limit(1);

  if (!order) {
    return null;
  }

  const [items, events] = await Promise.all([
    db
      .select({
        nameSnapshot: orderItems.nameSnapshot,
        sizeSnapshot: orderItems.sizeSnapshot,
        unitPrice: orderItems.unitPrice,
        qty: orderItems.qty,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id)),
    db
      .select({
        status: orderEvents.status,
        note: orderEvents.note,
        createdAt: orderEvents.createdAt,
      })
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(asc(orderEvents.createdAt), asc(orderEvents.id)),
  ]);

  return {
    orderNo: order.orderNo,
    status: order.status,
    customerName: order.customerName,
    district: order.district,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    total: order.total,
    paymentMethod: order.paymentMethod,
    courierProvider: order.courierProvider,
    courierTrackingCode: order.courierTrackingCode,
    courierStatus: order.courierStatus,
    createdAt: order.createdAt.toISOString(),
    items,
    events: events.map((ev) => ({
      status: ev.status,
      note: ev.note,
      createdAt: ev.createdAt.toISOString(),
    })),
  };
}

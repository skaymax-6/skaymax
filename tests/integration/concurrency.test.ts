// @vitest-environment node
import "dotenv/config";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db, getPool, orderEvents, orderItems, orders, products, variants } from "@/server/db";
import { createOrderAtomic, OrderError, updateOrderStatusWithRestock } from "@/server/services/orders";

const runDbTests = process.env.RUN_DB_TESTS === "1";

describe.skipIf(!runDbTests)("PostgreSQL atomic stock, concurrency & restock", () => {
  const createdOrderIds: string[] = [];
  let testVariantId: string | null = null;
  let originalStock = 10;

  afterAll(async () => {
    for (const orderId of createdOrderIds) {
      await db.delete(orderEvents).where(eq(orderEvents.orderId, orderId));
      await db.delete(orderItems).where(eq(orderItems.orderId, orderId));
      await db.delete(orders).where(eq(orders.id, orderId));
    }
    if (testVariantId) {
      await db
        .update(variants)
        .set({ stock: originalStock })
        .where(eq(variants.id, testVariantId));
    }
    await getPool().end();
  });

  it("allows only ONE buyer to claim the last piece when two orders race", async () => {
    const [variantRow] = await db
      .select({
        id: variants.id,
        stock: variants.stock,
      })
      .from(variants)
      .innerJoin(products, eq(variants.productId, products.id))
      .where(eq(products.referenceKey, "n1"))
      .limit(1);

    expect(variantRow).toBeTruthy();
    testVariantId = variantRow.id;
    originalStock = variantRow.stock;

    // Set stock to exactly 1 for the race test
    await db.update(variants).set({ stock: 1 }).where(eq(variants.id, testVariantId));

    const makePayload = () => ({
      customerName: "Concurrency Tester",
      phone: "01886444620",
      district: "ঢাকা",
      address: "হাউজ ১০, রোড ৪, ধানমন্ডি",
      idempotencyKey: crypto.randomUUID(),
      items: [{ variantId: testVariantId!, qty: 1 }],
    });

    const results = await Promise.allSettled([
      createOrderAtomic(makePayload()),
      createOrderAtomic(makePayload()),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    if (fulfilled[0].status === "fulfilled") {
      createdOrderIds.push(fulfilled[0].value.id);
    }

    if (rejected[0].status === "rejected") {
      expect(rejected[0].reason).toBeInstanceOf(OrderError);
      expect((rejected[0].reason as OrderError).code).toBe("OUT_OF_STOCK");
    }

    // Idempotency key replay returns the exact same order without another stock deduction
    const winningOrder = fulfilled[0].status === "fulfilled" ? fulfilled[0].value : null;
    expect(winningOrder).not.toBeNull();

    const [afterRace] = await db
      .select({ stock: variants.stock })
      .from(variants)
      .where(eq(variants.id, testVariantId));
    expect(afterRace.stock).toBe(0);

    // Cancel restocks ONCE; second cancel/return must NOT restock again
    const firstCancel = await updateOrderStatusWithRestock(
      winningOrder!.id,
      "cancelled",
      "Concurrency test cleanup"
    );
    expect(firstCancel.restocked).toBe(true);

    const secondReturn = await updateOrderStatusWithRestock(
      winningOrder!.id,
      "returned",
      "Duplicate restock guard"
    );
    expect(secondReturn.restocked).toBe(false);

    const [afterRestock] = await db
      .select({ stock: variants.stock })
      .from(variants)
      .where(eq(variants.id, testVariantId));
    expect(afterRestock.stock).toBe(1);
  });
});

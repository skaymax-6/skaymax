import { asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ORDER_STATUSES } from "@/lib/config/business";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { invalidateProductCache } from "@/features/catalog/queries";
import { db, orderEvents, orderItems, orders } from "@/server/db";
import { OrderError, updateOrderStatusWithRestock } from "@/server/services/orders";

const patchOrderSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional(),
});

export async function GET(
  _request: NextRequest,
  context: RouteContext<"/api/admin/orders/[id]">
) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  try {
    const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!order) {
      return NextResponse.json({ error: "অর্ডার পাওয়া যায়নি।" }, { status: 404 });
    }

    const [items, events] = await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      db
        .select()
        .from(orderEvents)
        .where(eq(orderEvents.orderId, order.id))
        .orderBy(asc(orderEvents.createdAt), asc(orderEvents.id)),
    ]);

    return NextResponse.json({
      order: {
        ...order,
        createdAt: order.createdAt.toISOString(),
        restockedAt: order.restockedAt ? order.restockedAt.toISOString() : null,
        items,
        events: events.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() })),
      },
    });
  } catch (err) {
    console.error("[Admin GET /api/admin/orders/[id]] Failed:", err);
    return NextResponse.json({ error: "অর্ডার তথ্য লোড করা যায়নি।" }, { status: 503 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/orders/[id]">
) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status payload" },
      { status: 400 }
    );
  }

  try {
    const result = await updateOrderStatusWithRestock(id, parsed.data.status, parsed.data.note);
    if (result.restocked || result.deducted) {
      await invalidateProductCache();
    }
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    console.error("[Admin PATCH /api/admin/orders/[id]] Failed:", err);
    return NextResponse.json({ error: "স্ট্যাটাস আপডেট করা যায়নি।" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext<"/api/admin/orders/[id]">
) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  try {
    const [existing] = await db.select({ id: orders.id }).from(orders).where(eq(orders.id, id)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "অর্ডার পাওয়া যায়নি।" }, { status: 404 });
    }

    await db.delete(orders).where(eq(orders.id, id));
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("[Admin DELETE /api/admin/orders/[id]] Failed:", err);
    return NextResponse.json({ error: "অর্ডার মুছে ফেলা যায়নি।" }, { status: 500 });
  }
}

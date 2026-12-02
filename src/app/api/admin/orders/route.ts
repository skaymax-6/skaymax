import { asc, desc, eq, ilike, or } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/config/business";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { db, orderEvents, orderItems, orders } from "@/server/db";

export async function GET(request: NextRequest) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const statusParam = request.nextUrl.searchParams.get("status");
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  try {
    const validStatus = ORDER_STATUSES.includes(statusParam as OrderStatus)
      ? (statusParam as OrderStatus)
      : null;

    const baseQuery = db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(100);

    const allOrders = validStatus
      ? await db
          .select()
          .from(orders)
          .where(eq(orders.status, validStatus))
          .orderBy(desc(orders.createdAt))
          .limit(100)
      : q
        ? await db
            .select()
            .from(orders)
            .where(
              or(
                ilike(orders.phone, `%${q}%`),
                ilike(orders.customerName, `%${q}%`)
              )
            )
            .orderBy(desc(orders.createdAt))
            .limit(100)
        : await baseQuery;

    const [itemsRows, eventRows] = await Promise.all([
      db.select().from(orderItems),
      db.select().from(orderEvents).orderBy(asc(orderEvents.createdAt), asc(orderEvents.id)),
    ]);

    const filteredOrders =
      q && /^\d+$/.test(q)
        ? allOrders.filter(
            (o) => String(o.orderNo) === q || o.phone.includes(q)
          )
        : q
          ? allOrders.filter(
              (o) =>
                o.phone.includes(q) ||
                o.customerName.toLowerCase().includes(q.toLowerCase()) ||
                String(o.orderNo) === q
            )
          : allOrders;

    const hydrated = filteredOrders.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
      restockedAt: o.restockedAt ? o.restockedAt.toISOString() : null,
      items: itemsRows.filter((i) => i.orderId === o.id),
      events: eventRows
        .filter((e) => e.orderId === o.id)
        .map((e) => ({
          ...e,
          createdAt: e.createdAt.toISOString(),
        })),
    }));

    return NextResponse.json({ orders: hydrated });
  } catch (err) {
    console.error("[Admin GET /api/admin/orders] Failed:", err);
    return NextResponse.json({ error: "অর্ডার তালিকা লোড করা যায়নি।" }, { status: 503 });
  }
}

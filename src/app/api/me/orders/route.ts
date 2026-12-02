import { desc, eq, or } from "drizzle-orm";
import { connection, NextResponse } from "next/server";
import { addresses, db, orderItems, orders } from "@/server/db";
import { getCustomerFromSessionCookie } from "@/server/services/otp";

export async function GET() {
  await connection();

  const customer = await getCustomerFromSessionCookie();
  if (!customer) {
    return NextResponse.json({ error: "লগইন প্রয়োজন।" }, { status: 401 });
  }

  try {
    const customerOrders = await db
      .select()
      .from(orders)
      .where(or(eq(orders.userId, customer.id), eq(orders.phone, customer.phone)))
      .orderBy(desc(orders.createdAt))
      .limit(50);

    const savedAddresses = await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, customer.id));

    const itemRows = customerOrders.length
      ? await db.select().from(orderItems)
      : [];

    return NextResponse.json({
      user: customer,
      addresses: savedAddresses,
      orders: customerOrders.map((o) => ({
        id: o.id,
        orderNo: o.orderNo,
        status: o.status,
        subtotal: o.subtotal,
        deliveryFee: o.deliveryFee,
        total: o.total,
        district: o.district,
        address: o.address,
        createdAt: o.createdAt.toISOString(),
        items: itemRows.filter((it) => it.orderId === o.id),
      })),
    });
  } catch (err) {
    console.error("[API GET /api/me/orders] Failed:", err);
    return NextResponse.json({ error: "অর্ডার ইতিহাস লোড করা যায়নি।" }, { status: 503 });
  }
}

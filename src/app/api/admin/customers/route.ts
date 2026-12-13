import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { db, orders, products, stockAlerts } from "@/server/db";
import { applyNoStoreSecurityHeaders } from "@/server/services/admin-auth";

export async function GET() {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [orderRows, alertRows] = await Promise.all([
      db
        .select({
          phone: orders.phone,
          customerName: orders.customerName,
          district: orders.district,
          status: orders.status,
          total: orders.total,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .orderBy(desc(orders.createdAt))
        .limit(1000),
      db
        .select({
          id: stockAlerts.id,
          productId: stockAlerts.productId,
          productNameBn: products.nameBn,
          productSlug: products.slug,
          size: stockAlerts.size,
          phone: stockAlerts.phone,
          status: stockAlerts.status,
          createdAt: stockAlerts.createdAt,
          notifiedAt: stockAlerts.notifiedAt,
        })
        .from(stockAlerts)
        .innerJoin(products, eq(stockAlerts.productId, products.id))
        .orderBy(desc(stockAlerts.createdAt))
        .limit(200),
    ]);

    const customerMap = new Map<
      string,
      {
        phone: string;
        latestName: string;
        latestDistrict: string;
        totalOrders: number;
        deliveredCount: number;
        cancelledOrReturnedCount: number;
        totalSpent: number;
        lastOrderAt: string;
      }
    >();

    for (const row of orderRows) {
      const existing = customerMap.get(row.phone);
      const isCancelledOrReturned = row.status === "cancelled" || row.status === "returned";
      if (!existing) {
        customerMap.set(row.phone, {
          phone: row.phone,
          latestName: row.customerName,
          latestDistrict: row.district,
          totalOrders: 1,
          deliveredCount: row.status === "delivered" ? 1 : 0,
          cancelledOrReturnedCount: isCancelledOrReturned ? 1 : 0,
          totalSpent: isCancelledOrReturned ? 0 : row.total,
          lastOrderAt: row.createdAt.toISOString(),
        });
      } else {
        existing.totalOrders += 1;
        if (row.status === "delivered") existing.deliveredCount += 1;
        if (isCancelledOrReturned) {
          existing.cancelledOrReturnedCount += 1;
        } else {
          existing.totalSpent += row.total;
        }
      }
    }

    const res = NextResponse.json({
      customers: Array.from(customerMap.values()),
      alerts: alertRows.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
        notifiedAt: a.notifiedAt ? a.notifiedAt.toISOString() : null,
      })),
    });
    return applyNoStoreSecurityHeaders(res);
  } catch (err) {
    console.error("[Admin GET /api/admin/customers] Failed:", err);
    return NextResponse.json({ error: "ক্রেতাদের তথ্য লোড করা যায়নি।" }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const alertId = request.nextUrl.searchParams.get("alertId")?.trim() ?? "";
  const phone = request.nextUrl.searchParams.get("phone")?.trim() ?? "";

  try {
    if (alertId) {
      if (!z.string().uuid().safeParse(alertId).success) {
        return NextResponse.json({ error: "Invalid alert ID" }, { status: 400 });
      }
      await db.delete(stockAlerts).where(eq(stockAlerts.id, alertId));
      return NextResponse.json({ deleted: true, type: "alert", id: alertId });
    }

    if (phone) {
      await db.delete(orders).where(eq(orders.phone, phone));
      await db.delete(stockAlerts).where(eq(stockAlerts.phone, phone));
      return NextResponse.json({ deleted: true, type: "customer", phone });
    }

    return NextResponse.json({ error: "alertId বা phone দিন।" }, { status: 400 });
  } catch (err) {
    console.error("[Admin DELETE /api/admin/customers] Failed:", err);
    return NextResponse.json({ error: "রেকর্ড মুছে ফেলা যায়নি।" }, { status: 500 });
  }
}

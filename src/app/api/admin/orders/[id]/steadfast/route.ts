import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { invalidateProductCache } from "@/features/catalog/queries";
import { db, orderEvents, orderItems, orders } from "@/server/db";
import { verifySameOriginRequest } from "@/server/services/admin-auth";
import { OrderError, updateOrderStatusWithRestock } from "@/server/services/orders";
import {
  createSteadfastOrder,
  fetchSteadfastDeliveryStatus,
  SteadfastError,
} from "@/server/services/steadfast";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "অনুমোদিত অরিজিন থেকে অনুরোধ করুন।" }, { status: 403 });
  }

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

    if (order.courierConsignmentId && order.courierTrackingCode) {
      return NextResponse.json(
        {
          error: `এই অর্ডারটি আগেই Steadfast কুরিয়ারে অ্যাসাইন করা হয়েছে (Tracking: ${order.courierTrackingCode})।`,
          trackingCode: order.courierTrackingCode,
          consignmentId: order.courierConsignmentId,
        },
        { status: 409 }
      );
    }

    if (order.status === "cancelled" || order.status === "returned" || order.status === "delivered") {
      return NextResponse.json(
        { error: `${order.status} অর্ডার কুরিয়ারে পাঠানো যাবে না।` },
        { status: 400 }
      );
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    const itemsSummary = items
      .map((i) => `${i.nameSnapshot} (${i.sizeSnapshot}) x${i.qty}`)
      .join(", ");

    const consignment = await createSteadfastOrder({
      orderNo: order.orderNo,
      customerName: order.customerName,
      phone: order.phone,
      address: order.address,
      district: order.district,
      total: order.total,
      itemsSummary: itemsSummary || `SkayMax Order #${order.orderNo}`,
    });

    await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({
          courierProvider: "steadfast",
          courierConsignmentId: consignment.consignmentId,
          courierTrackingCode: consignment.trackingCode,
          courierStatus: consignment.courierStatus,
          courierAssignedAt: new Date(),
          status: "shipped",
        })
        .where(eq(orders.id, order.id));

      await tx.insert(orderEvents).values({
        orderId: order.id,
        status: "shipped",
        note: `Steadfast কুরিয়ারে অ্যাসাইন হয়েছে · Tracking: ${consignment.trackingCode} (CID: ${consignment.consignmentId})`,
      });
    });

    return NextResponse.json({
      ok: true,
      courierProvider: "steadfast",
      consignmentId: consignment.consignmentId,
      trackingCode: consignment.trackingCode,
      courierStatus: consignment.courierStatus,
      status: "shipped",
    });
  } catch (err) {
    if (err instanceof SteadfastError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[Admin POST /api/admin/orders/[id]/steadfast] Failed:", err);
    return NextResponse.json({ error: "Steadfast কুরিয়ারে পাঠানো যায়নি।" }, { status: 500 });
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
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

    if (!order.courierTrackingCode && !order.courierConsignmentId) {
      return NextResponse.json(
        { error: "এই অর্ডারটি এখনো Steadfast-এ অ্যাসাইন করা হয়নি।" },
        { status: 400 }
      );
    }

    const live = await fetchSteadfastDeliveryStatus({
      trackingCode: order.courierTrackingCode,
      consignmentId: order.courierConsignmentId,
    });

    await db
      .update(orders)
      .set({ courierStatus: live.courierStatus })
      .where(eq(orders.id, order.id));

    let orderStatus = order.status;
    let restocked = false;
    let deducted = false;

    if (
      live.mappedOrderStatus &&
      live.mappedOrderStatus !== order.status &&
      (live.mappedOrderStatus === "delivered" || live.mappedOrderStatus === "cancelled")
    ) {
      const transitioned = await updateOrderStatusWithRestock(
        order.id,
        live.mappedOrderStatus,
        `Steadfast সিঙ্ক: ${live.courierStatus}`
      );
      orderStatus = transitioned.status;
      restocked = transitioned.restocked;
      deducted = transitioned.deducted;
      if (restocked || deducted) {
        await invalidateProductCache();
      }
    }

    return NextResponse.json({
      ok: true,
      courierStatus: live.courierStatus,
      orderStatus,
      restocked,
      deducted,
    });
  } catch (err) {
    if (err instanceof SteadfastError || err instanceof OrderError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    console.error("[Admin GET /api/admin/orders/[id]/steadfast] Failed:", err);
    return NextResponse.json({ error: "Steadfast স্ট্যাটাস আপডেট করা যায়নি।" }, { status: 500 });
  }
}

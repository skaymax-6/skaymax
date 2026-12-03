import { asc, eq, inArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { invalidateProductCache } from "@/features/catalog/queries";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { getDeliveryFeeConfig, STORE_INFO } from "@/lib/config/business";
import { db, products, stockAlerts, users } from "@/server/db";
import { getRedis, REDIS_KEYS } from "@/server/redis";
import {
  applyNoStoreSecurityHeaders,
  verifySameOriginRequest,
} from "@/server/services/admin-auth";
import { isSteadfastConfigured } from "@/server/services/steadfast";

const settingsActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("clear_cache"),
  }),
  z.object({
    action: z.literal("update_team_role"),
    userId: z.string().uuid(),
    role: z.enum(["admin", "staff", "customer"]),
  }),
]);

export async function GET() {
  let actor;
  try {
    actor = await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [teamRows, prodRows, waitingAlerts] = await Promise.all([
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
          twoFactorEnabled: users.twoFactorEnabled,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(inArray(users.role, ["admin", "staff"]))
        .orderBy(asc(users.createdAt)),
      db.select({ isActive: products.isActive }).from(products),
      db
        .select({ id: stockAlerts.id })
        .from(stockAlerts)
        .where(eq(stockAlerts.status, "waiting")),
    ]);

    let redisHealthy = false;
    try {
      const pong = await getRedis().ping();
      redisHealthy = pong === "PONG";
    } catch {
      redisHealthy = false;
    }

    const deliveryFees = getDeliveryFeeConfig();

    const res = NextResponse.json({
      actorRole: actor.role,
      actorId: actor.id,
      store: {
        brandName: STORE_INFO.brandName,
        phoneDisplay: STORE_INFO.phoneDisplay,
        addressBn: STORE_INFO.addressBn,
        sizeExchangeDays: STORE_INFO.sizeExchangeDays,
        deliveryEtaDhakaBn: STORE_INFO.deliveryEtaDhakaBn,
        deliveryEtaOutsideBn: STORE_INFO.deliveryEtaOutsideBn,
        otpEnabled: process.env.ENABLE_PHONE_OTP === "true",
        masterKeyConfigured: (process.env.ADMIN_MASTER_KEY?.trim().length ?? 0) >= 12,
        steadfastConfigured: isSteadfastConfigured(),
      },
      deliveryFees,
      system: {
        dbConnected: true,
        redisHealthy,
        activeProductsCount: prodRows.filter((p) => p.isActive).length,
        totalProductsCount: prodRows.length,
        waitingStockAlertsCount: waitingAlerts.length,
      },
      team: teamRows.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      })),
    });
    return applyNoStoreSecurityHeaders(res);
  } catch (err) {
    console.error("[Admin GET /api/admin/settings] Failed:", err);
    return NextResponse.json({ error: "সেটিংস লোড করা যায়নি।" }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "অনুমোদিত অরিজিন থেকে অনুরোধ করুন।" }, { status: 403 })
    );
  }

  let actor;
  try {
    actor = await requireStaffOrAdmin({ requireAdmin: true });
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = settingsActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid settings request" },
      { status: 400 }
    );
  }

  try {
    if (parsed.data.action === "clear_cache") {
      await invalidateProductCache();
      try {
        const redis = getRedis();
        const productKeys = await redis.keys(`${REDIS_KEYS.productPrefix()}*`);
        if (productKeys.length > 0) {
          await redis.del(...productKeys);
        }
      } catch {
        // Optional Redis sweep
      }
      return applyNoStoreSecurityHeaders(
        NextResponse.json({
          ok: true,
          message: "স্টোরফ্রন্ট ক্যাটালগ ও পণ্য ক্যাশ সফলভাবে পরিষ্কার করা হয়েছে।",
        })
      );
    }

    const { userId, role } = parsed.data;
    if (userId === actor.id) {
      return NextResponse.json(
        { error: "নিরাপত্তার স্বার্থে নিজের রোল নিজে পরিবর্তন করা যাবে না।" },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning({ id: users.id, role: users.role, email: users.email });

    if (!updated) {
      return NextResponse.json({ error: "ব্যবহারকারী পাওয়া যায়নি।" }, { status: 404 });
    }

    console.info(
      `[Security] Admin ${actor.email ?? actor.id} changed role for ${updated.email ?? updated.id} -> ${updated.role}`
    );

    return applyNoStoreSecurityHeaders(
      NextResponse.json({
        ok: true,
        message: "টিম মেম্বারের রোল সফলভাবে আপডেট হয়েছে।",
      })
    );
  } catch (err) {
    console.error("[Admin POST /api/admin/settings] Failed:", err);
    return NextResponse.json({ error: "অপারেশনটি সম্পন্ন করা যায়নি।" }, { status: 500 });
  }
}

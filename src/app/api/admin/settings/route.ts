import { asc, eq, inArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { invalidateProductCache } from "@/features/catalog/queries";
import {
  getStoredAnalyticsSettings,
  updateAnalyticsSettings,
} from "@/features/analytics/queries";
import { analyticsSettingsSchema } from "@/features/analytics/schema";
import {
  getLiveDeliveryFeeConfig,
  getStorefrontCms,
  updateStorefrontCms,
} from "@/features/cms/queries";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { db, products, stockAlerts, users } from "@/server/db";
import { getRedis, REDIS_KEYS } from "@/server/redis";
import {
  applyNoStoreSecurityHeaders,
  verifySameOriginRequest,
} from "@/server/services/admin-auth";
import { isSteadfastConfigured } from "@/server/services/steadfast";
import { getR2ConfigStatus, syncLocalProductImagesToR2 } from "@/server/storage/r2";

const settingsActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("clear_cache"),
  }),
  z.object({
    action: z.literal("sync_images_to_r2"),
  }),
  z.object({
    action: z.literal("update_delivery_fees"),
    deliveryFeeDhaka: z.coerce.number().int().min(0).max(5000),
    deliveryFeeOutside: z.coerce.number().int().min(0).max(5000),
    deliveryEtaDhakaBn: z.string().trim().min(1).max(60).optional(),
    deliveryEtaOutsideBn: z.string().trim().min(1).max(60).optional(),
  }),
  z.object({
    action: z.literal("update_analytics"),
    ...analyticsSettingsSchema.shape,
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

    const [deliveryFees, cms, analytics] = await Promise.all([
      getLiveDeliveryFeeConfig(),
      getStorefrontCms(),
      getStoredAnalyticsSettings(),
    ]);

    const res = NextResponse.json({
      actorRole: actor.role,
      actorId: actor.id,
      store: {
        brandName: cms.brandName,
        phoneDisplay: cms.phoneDisplay,
        addressBn: cms.addressBn,
        sizeExchangeDays: cms.sizeExchangeDays,
        deliveryEtaDhakaBn: cms.deliveryEtaDhakaBn,
        deliveryEtaOutsideBn: cms.deliveryEtaOutsideBn,
        otpEnabled: process.env.ENABLE_PHONE_OTP === "true",
        masterKeyConfigured: (process.env.ADMIN_MASTER_KEY?.trim().length ?? 0) >= 12,
        steadfastConfigured: isSteadfastConfigured(),
      },
      deliveryFees: {
        dhaka: deliveryFees.dhaka,
        outside: deliveryFees.outside,
        isConfigured: deliveryFees.isConfigured,
      },
      analytics,
      system: {
        dbConnected: true,
        redisHealthy,
        activeProductsCount: prodRows.filter((p) => p.isActive).length,
        totalProductsCount: prodRows.length,
        waitingStockAlertsCount: waitingAlerts.length,
      },
      storage: getR2ConfigStatus(),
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
          message: "Storefront catalog and product cache flushed successfully.",
        })
      );
    }

    if (parsed.data.action === "sync_images_to_r2") {
      const status = getR2ConfigStatus();
      if (!status.configured) {
        return applyNoStoreSecurityHeaders(
          NextResponse.json(
            { error: `Cloudflare R2 is not configured (${status.missingKeys.join(", ")}).` },
            { status: 400 }
          )
        );
      }
      const syncResult = await syncLocalProductImagesToR2();
      await invalidateProductCache();
      return applyNoStoreSecurityHeaders(
        NextResponse.json({
          ok: true,
          syncResult,
          message: `Synced ${syncResult.uploadedCount} product image(s) to Cloudflare R2 (${status.bucket}).`,
        })
      );
    }

    if (parsed.data.action === "update_delivery_fees") {
      const currentCms = await getStorefrontCms();
      const updatedCms = await updateStorefrontCms({
        ...currentCms,
        deliveryFeeDhaka: parsed.data.deliveryFeeDhaka,
        deliveryFeeOutside: parsed.data.deliveryFeeOutside,
        deliveryEtaDhakaBn:
          parsed.data.deliveryEtaDhakaBn ?? currentCms.deliveryEtaDhakaBn,
        deliveryEtaOutsideBn:
          parsed.data.deliveryEtaOutsideBn ?? currentCms.deliveryEtaOutsideBn,
      });

      return applyNoStoreSecurityHeaders(
        NextResponse.json({
          ok: true,
          deliveryFees: {
            dhaka: updatedCms.deliveryFeeDhaka,
            outside: updatedCms.deliveryFeeOutside,
            isConfigured: true,
          },
          message: `Delivery charges updated: Dhaka ৳${updatedCms.deliveryFeeDhaka}, Outside Dhaka ৳${updatedCms.deliveryFeeOutside}.`,
        })
      );
    }

    if (parsed.data.action === "update_analytics") {
      const analytics = await updateAnalyticsSettings({
        gtmId: parsed.data.gtmId,
        gaMeasurementId: parsed.data.gaMeasurementId,
        metaPixelId: parsed.data.metaPixelId,
        tiktokPixelId: parsed.data.tiktokPixelId,
      });

      return applyNoStoreSecurityHeaders(
        NextResponse.json({
          ok: true,
          analytics,
          message: "Analytics / pixel settings saved. Storefront will use the new IDs on the next page load.",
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

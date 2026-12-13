import { cache } from "react";
import { eq } from "drizzle-orm";
import { isDhakaDistrict } from "@/lib/config/business";
import { formatDbUnavailableMessage } from "@/lib/utils";
import { db, siteSettings } from "@/server/db";
import { getRedis, getRedisKeyPrefix } from "@/server/redis";
import {
  INITIAL_STOREFRONT_CMS_SEED,
  storefrontCmsSchema,
  type StorefrontCmsConfig,
} from "./schema";

export const STOREFRONT_CMS_KEY = "storefront";
const CMS_MEMORY_TTL_MS = 120_000;
let cmsMemoryCache: { data: StorefrontCmsConfig; expiresAt: number } | null = null;
let lastCmsWarnAt = 0;

function withFastRedisTimeout<T>(promise: Promise<T>, ms = 350): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), ms);
    }),
  ]);
}

function cmsCacheKey(): string {
  return `${getRedisKeyPrefix()}:cms:${STOREFRONT_CMS_KEY}`;
}

export async function invalidateStorefrontCmsCache(): Promise<void> {
  cmsMemoryCache = null;
  try {
    await withFastRedisTimeout(getRedis().del(cmsCacheKey()), 400);
  } catch {
    // Ignore cache delete failure when Redis is temporarily offline
  }
}

/**
 * Loads storefront content and About/Craft/FAQ/Brand copy strictly from PostgreSQL `site_settings`.
 * Auto-seeds the initial row on first access if empty so live databases never show missing content.
 */
async function loadStorefrontCmsUncached(): Promise<StorefrontCmsConfig> {
  if (cmsMemoryCache && Date.now() < cmsMemoryCache.expiresAt) {
    return cmsMemoryCache.data;
  }

  try {
    const cached = await withFastRedisTimeout(getRedis().get(cmsCacheKey()), 350);
    if (cached) {
      const parsed = storefrontCmsSchema.safeParse(JSON.parse(cached));
      if (parsed.success) {
        cmsMemoryCache = { data: parsed.data, expiresAt: Date.now() + CMS_MEMORY_TTL_MS };
        return parsed.data;
      }
    }
  } catch {
    // Fallback to DB if Redis cache miss or unavailable
  }

  try {
    const [row] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, STOREFRONT_CMS_KEY))
      .limit(1);

    if (!row) {
      await db
        .insert(siteSettings)
        .values({
          key: STOREFRONT_CMS_KEY,
          value: INITIAL_STOREFRONT_CMS_SEED,
        })
        .onConflictDoNothing();

      cmsMemoryCache = {
        data: INITIAL_STOREFRONT_CMS_SEED,
        expiresAt: Date.now() + CMS_MEMORY_TTL_MS,
      };
      void withFastRedisTimeout(
        getRedis().set(
          cmsCacheKey(),
          JSON.stringify(INITIAL_STOREFRONT_CMS_SEED),
          "EX",
          300
        ),
        400
      ).catch(() => {});
      return INITIAL_STOREFRONT_CMS_SEED;
    }

    const merged = storefrontCmsSchema.safeParse({
      ...INITIAL_STOREFRONT_CMS_SEED,
      ...(typeof row.value === "object" && row.value !== null ? row.value : {}),
    });
    const config = merged.success ? merged.data : INITIAL_STOREFRONT_CMS_SEED;

    cmsMemoryCache = { data: config, expiresAt: Date.now() + CMS_MEMORY_TTL_MS };
    void withFastRedisTimeout(
      getRedis().set(cmsCacheKey(), JSON.stringify(config), "EX", 300),
      400
    ).catch(() => {});

    return config;
  } catch (err) {
    const now = Date.now();
    if (!lastCmsWarnAt || now - lastCmsWarnAt > 30_000) {
      lastCmsWarnAt = now;
      console.warn("[CMS] Database unavailable, using seed fallback:", formatDbUnavailableMessage(err));
    }
    return INITIAL_STOREFRONT_CMS_SEED;
  }
}

export const getStorefrontCms = cache(loadStorefrontCmsUncached);

export async function updateStorefrontCms(
  nextConfig: StorefrontCmsConfig
): Promise<StorefrontCmsConfig> {
  const validated = storefrontCmsSchema.parse(nextConfig);

  await db
    .insert(siteSettings)
    .values({
      key: STOREFRONT_CMS_KEY,
      value: validated,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: {
        value: validated,
        updatedAt: new Date(),
      },
    });

  await invalidateStorefrontCmsCache();
  return validated;
}

export async function getLiveDeliveryFeeConfig(): Promise<{
  dhaka: number;
  outside: number;
  isConfigured: boolean;
  etaDhakaBn: string;
  etaOutsideBn: string;
}> {
  const cms = await getStorefrontCms();
  return {
    dhaka: cms.deliveryFeeDhaka,
    outside: cms.deliveryFeeOutside,
    isConfigured: true,
    etaDhakaBn: cms.deliveryEtaDhakaBn,
    etaOutsideBn: cms.deliveryEtaOutsideBn,
  };
}

export async function resolveLiveDeliveryFee(district: string): Promise<{
  amount: number;
  isConfigured: boolean;
}> {
  const cfg = await getLiveDeliveryFeeConfig();
  return {
    amount: isDhakaDistrict(district) ? cfg.dhaka : cfg.outside,
    isConfigured: cfg.isConfigured,
  };
}

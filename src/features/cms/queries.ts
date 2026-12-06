import { eq } from "drizzle-orm";
import { db, siteSettings } from "@/server/db";
import { getRedis, getRedisKeyPrefix } from "@/server/redis";
import {
  INITIAL_STOREFRONT_CMS_SEED,
  storefrontCmsSchema,
  type StorefrontCmsConfig,
} from "./schema";

export const STOREFRONT_CMS_KEY = "storefront";

function cmsCacheKey(): string {
  return `${getRedisKeyPrefix()}:cms:${STOREFRONT_CMS_KEY}`;
}

export async function invalidateStorefrontCmsCache(): Promise<void> {
  try {
    await getRedis().del(cmsCacheKey());
  } catch {
    // Ignore cache delete failure when Redis is temporarily offline
  }
}

/**
 * Loads storefront content and About/Craft/FAQ/Brand copy strictly from PostgreSQL `site_settings`.
 * Auto-seeds the initial row on first access if empty so live databases never show missing content.
 */
export async function getStorefrontCms(): Promise<StorefrontCmsConfig> {
  try {
    const cached = await getRedis().get(cmsCacheKey());
    if (cached) {
      const parsed = storefrontCmsSchema.safeParse(JSON.parse(cached));
      if (parsed.success) return parsed.data;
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

      try {
        await getRedis().set(
          cmsCacheKey(),
          JSON.stringify(INITIAL_STOREFRONT_CMS_SEED),
          "EX",
          300
        );
      } catch {
        // Ignore Redis cache write error
      }
      return INITIAL_STOREFRONT_CMS_SEED;
    }

    const merged = storefrontCmsSchema.safeParse({
      ...INITIAL_STOREFRONT_CMS_SEED,
      ...(typeof row.value === "object" && row.value !== null ? row.value : {}),
    });
    const config = merged.success ? merged.data : INITIAL_STOREFRONT_CMS_SEED;

    try {
      await getRedis().set(cmsCacheKey(), JSON.stringify(config), "EX", 300);
    } catch {
      // Ignore Redis cache write error
    }

    return config;
  } catch (err) {
    console.warn("[CMS] Database read failed, using seed fallback:", (err as Error).message);
    return INITIAL_STOREFRONT_CMS_SEED;
  }
}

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

import { cache } from "react";
import { eq } from "drizzle-orm";
import { formatDbUnavailableMessage } from "@/lib/utils";
import { db, siteSettings } from "@/server/db";
import { getRedis, getRedisKeyPrefix } from "@/server/redis";
import {
  INITIAL_ANALYTICS_SETTINGS,
  analyticsSettingsSchema,
  type AnalyticsSettings,
} from "./schema";

export const ANALYTICS_SETTINGS_KEY = "analytics";
let analyticsMemoryCache: AnalyticsSettings | null = null;
let analyticsDbWarnedOnce = false;

function withFastRedisTimeout<T>(promise: Promise<T>, ms = 350): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), ms);
    }),
  ]);
}

function analyticsCacheKey(): string {
  return `${getRedisKeyPrefix()}:settings:${ANALYTICS_SETTINGS_KEY}`;
}

/** Env fills only blank DB fields so admin can clear a value to disable (unless .env still set). */
function envFallback(settings: AnalyticsSettings): AnalyticsSettings {
  return {
    gtmId: settings.gtmId || process.env.NEXT_PUBLIC_GTM_ID?.trim() || "",
    gaMeasurementId:
      settings.gaMeasurementId || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "",
    metaPixelId:
      settings.metaPixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || "",
    tiktokPixelId: settings.tiktokPixelId || "",
  };
}

/** Raw DB row for admin forms (no env overlay). */
async function loadStoredAnalyticsSettings(): Promise<AnalyticsSettings> {
  try {
    const [row] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, ANALYTICS_SETTINGS_KEY))
      .limit(1);

    if (!row) {
      await db
        .insert(siteSettings)
        .values({
          key: ANALYTICS_SETTINGS_KEY,
          value: INITIAL_ANALYTICS_SETTINGS,
        })
        .onConflictDoNothing();
      return INITIAL_ANALYTICS_SETTINGS;
    }

    const merged = analyticsSettingsSchema.safeParse({
      ...INITIAL_ANALYTICS_SETTINGS,
      ...(typeof row.value === "object" && row.value !== null ? row.value : {}),
    });
    return merged.success ? merged.data : INITIAL_ANALYTICS_SETTINGS;
  } catch {
    return INITIAL_ANALYTICS_SETTINGS;
  }
}

export async function getStoredAnalyticsSettings(): Promise<AnalyticsSettings> {
  return loadStoredAnalyticsSettings();
}

export async function invalidateAnalyticsSettingsCache(): Promise<void> {
  analyticsMemoryCache = null;
  try {
    await withFastRedisTimeout(getRedis().del(analyticsCacheKey()), 400);
  } catch {
    // ignore
  }
}

async function loadAnalyticsSettingsUncached(): Promise<AnalyticsSettings> {
  if (analyticsMemoryCache) {
    return analyticsMemoryCache;
  }

  try {
    const cached = await withFastRedisTimeout(getRedis().get(analyticsCacheKey()), 350);
    if (cached) {
      const parsed = analyticsSettingsSchema.safeParse(JSON.parse(cached));
      if (parsed.success) {
        analyticsMemoryCache = envFallback(parsed.data);
        return analyticsMemoryCache;
      }
    }
  } catch {
    // DB fallback
  }

  try {
    const [row] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, ANALYTICS_SETTINGS_KEY))
      .limit(1);

    if (!row) {
      const seeded = envFallback(INITIAL_ANALYTICS_SETTINGS);
      await db
        .insert(siteSettings)
        .values({
          key: ANALYTICS_SETTINGS_KEY,
          value: INITIAL_ANALYTICS_SETTINGS,
        })
        .onConflictDoNothing();

      analyticsMemoryCache = seeded;
      void withFastRedisTimeout(
        getRedis().set(analyticsCacheKey(), JSON.stringify(INITIAL_ANALYTICS_SETTINGS), "EX", 300),
        400
      ).catch(() => {});
      return seeded;
    }

    const merged = analyticsSettingsSchema.safeParse({
      ...INITIAL_ANALYTICS_SETTINGS,
      ...(typeof row.value === "object" && row.value !== null ? row.value : {}),
    });
    const stored = merged.success ? merged.data : INITIAL_ANALYTICS_SETTINGS;
    const config = envFallback(stored);

    analyticsMemoryCache = config;
    void withFastRedisTimeout(
      getRedis().set(analyticsCacheKey(), JSON.stringify(stored), "EX", 300),
      400
    ).catch(() => {});

    return config;
  } catch (err) {
    if (!analyticsDbWarnedOnce) {
      analyticsDbWarnedOnce = true;
      console.warn(
        "[Analytics] Database unavailable, using env/seed fallback:",
        formatDbUnavailableMessage(err)
      );
    }
    return envFallback(INITIAL_ANALYTICS_SETTINGS);
  }
}

export const getAnalyticsSettings = cache(loadAnalyticsSettingsUncached);

export async function updateAnalyticsSettings(
  nextConfig: AnalyticsSettings
): Promise<AnalyticsSettings> {
  const validated = analyticsSettingsSchema.parse(nextConfig);

  await db
    .insert(siteSettings)
    .values({
      key: ANALYTICS_SETTINGS_KEY,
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

  await invalidateAnalyticsSettingsCache();
  return validated;
}

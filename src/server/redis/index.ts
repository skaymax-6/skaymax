import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redisClient?: Redis;
  lastErrorLogAt?: number;
};

export function getRedisKeyPrefix(): string {
  return process.env.REDIS_KEY_PREFIX?.trim() || "skx";
}

export const REDIS_KEYS = {
  product: (slug: string) => `${getRedisKeyPrefix()}:product:${slug}`,
  productPrefix: () => `${getRedisKeyPrefix()}:product:`,
  catalogHydrated: () => `${getRedisKeyPrefix()}:catalog:hydrated:v1`,
  productList: (queryHash: string) => `${getRedisKeyPrefix()}:products:list:${queryHash}`,
  productListPrefix: () => `${getRedisKeyPrefix()}:products:list:`,
  otp: (phone: string) => `${getRedisKeyPrefix()}:otp:${phone}`,
  rateLimit: (route: string, id: string) => `${getRedisKeyPrefix()}:rl:${route}:${id}`,
  lockout: (scope: string, id: string) => `${getRedisKeyPrefix()}:lockout:${scope}:${id}`,
  fail: (scope: string, id: string) => `${getRedisKeyPrefix()}:fail:${scope}:${id}`,
  idempotency: (key: string) => `${getRedisKeyPrefix()}:idem:${key}`,
} as const;

export const REDIS_TTL_SECONDS = {
  catalogHydrated: 5 * 60,
  productCache: 5 * 60,
  otp: 5 * 60,
  idempotency: 24 * 60 * 60,
} as const;

export function getRedis(): Redis {
  if (!globalForRedis.redisClient) {
    const url = process.env.REDIS_URL;
    if (!url) {
      throw new Error("REDIS_URL environment variable is not set");
    }
    const client = new Redis(url, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      connectTimeout: 1500,
      retryStrategy(times) {
        return Math.min(times * 1000, 30_000);
      },
    });
    client.on("error", (err) => {
      const now = Date.now();
      if (!globalForRedis.lastErrorLogAt || now - globalForRedis.lastErrorLogAt > 30_000) {
        globalForRedis.lastErrorLogAt = now;
        console.warn("[Redis] Unavailable (continuing without cache):", err.message || err.name);
      }
    });
    globalForRedis.redisClient = client;
  }
  return globalForRedis.redisClient;
}

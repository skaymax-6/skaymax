import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redisClient?: Redis;
};

export const REDIS_KEYS = {
  product: (slug: string) => `product:${slug}`,
  productList: (queryHash: string) => `products:list:${queryHash}`,
  otp: (phone: string) => `otp:${phone}`,
  rateLimit: (route: string, id: string) => `rl:${route}:${id}`,
  idempotency: (key: string) => `idem:${key}`,
} as const;

export const REDIS_TTL_SECONDS = {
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
    });
    client.on("error", (err) => {
      console.error("[Redis] Client error:", err.message);
    });
    globalForRedis.redisClient = client;
  }
  return globalForRedis.redisClient;
}

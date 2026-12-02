import { getRedis, REDIS_KEYS } from "./index";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Fixed-window Redis rate limiter. Fails open if Redis is temporarily unavailable
 * so legitimate orders are never blocked by a cache outage.
 */
export async function checkRateLimit(
  route: string,
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  try {
    const redis = getRedis();
    const key = REDIS_KEYS.rateLimit(route, identifier);
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, windowSeconds);
    }
    const ttl = count > limit ? Math.max(1, await redis.ttl(key)) : windowSeconds;
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: ttl,
    };
  } catch (err) {
    console.warn("[RateLimit] Redis unavailable; allowing request:", (err as Error).message);
    return {
      allowed: true,
      remaining: limit,
      retryAfterSeconds: 0,
    };
  }
}

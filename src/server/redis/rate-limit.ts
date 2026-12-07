import { getRedis, REDIS_KEYS } from "./index";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface MemoryBucket {
  count: number;
  expiresAt: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();
const memoryLocks = new Map<string, number>();

function checkMemoryRateLimit(key: string, limit: number, windowSeconds: number): RateLimitResult {
  const now = Date.now();
  if (memoryBuckets.size > 5000) {
    for (const [k, v] of memoryBuckets) {
      if (v.expiresAt <= now) memoryBuckets.delete(k);
    }
  }

  const existing = memoryBuckets.get(key);
  if (!existing || existing.expiresAt <= now) {
    memoryBuckets.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: windowSeconds };
  }

  existing.count += 1;
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds,
  };
}

/**
 * Fixed-window Redis rate limiter. Fails open if Redis is temporarily unavailable
 * so legitimate orders are never blocked by a cache outage.
 */
async function runCheckRateLimitRedis(
  route: string,
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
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
}

export async function checkRateLimit(
  route: string,
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  try {
    const result = await Promise.race([
      runCheckRateLimitRedis(route, identifier, limit, windowSeconds),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Redis rate limit timeout")), 450);
      }),
    ]);
    return result;
  } catch (err) {
    console.warn("[RateLimit] Redis unavailable; allowing request:", (err as Error).message);
    return {
      allowed: true,
      remaining: limit,
      retryAfterSeconds: 0,
    };
  }
}

/**
 * Security-critical fixed-window rate limiter that falls back to process memory
 * instead of failing open when Redis is unreachable.
 */
export async function checkStrictRateLimit(
  route: string,
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const key = REDIS_KEYS.rateLimit(route, identifier);
  try {
    const redis = getRedis();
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
    console.warn("[StrictRateLimit] Redis unavailable; using memory fallback:", (err as Error).message);
    return checkMemoryRateLimit(key, limit, windowSeconds);
  }
}

export async function getAuthLockoutSeconds(scope: string, identifier: string): Promise<number> {
  const lockKey = REDIS_KEYS.lockout(scope, identifier);
  const now = Date.now();

  const memUntil = memoryLocks.get(lockKey);
  if (memUntil) {
    if (memUntil > now) {
      return Math.max(1, Math.ceil((memUntil - now) / 1000));
    }
    memoryLocks.delete(lockKey);
  }

  try {
    const redis = getRedis();
    const ttl = await redis.ttl(lockKey);
    return ttl > 0 ? ttl : 0;
  } catch {
    return 0;
  }
}

export async function recordAuthFailure(
  scope: string,
  identifier: string,
  maxFailures: number,
  failWindowSeconds: number,
  lockSeconds: number
): Promise<{ locked: boolean; retryAfterSeconds: number; attempts: number }> {
  const failKey = REDIS_KEYS.fail(scope, identifier);
  const lockKey = REDIS_KEYS.lockout(scope, identifier);

  try {
    const redis = getRedis();
    const attempts = await redis.incr(failKey);
    if (attempts === 1) {
      await redis.expire(failKey, failWindowSeconds);
    }
    if (attempts >= maxFailures) {
      await redis.set(lockKey, "1", "EX", lockSeconds);
      await redis.del(failKey);
      memoryLocks.set(lockKey, Date.now() + lockSeconds * 1000);
      return { locked: true, retryAfterSeconds: lockSeconds, attempts };
    }
    return { locked: false, retryAfterSeconds: 0, attempts };
  } catch {
    const memRes = checkMemoryRateLimit(failKey, maxFailures - 1, failWindowSeconds);
    if (!memRes.allowed) {
      memoryLocks.set(lockKey, Date.now() + lockSeconds * 1000);
      memoryBuckets.delete(failKey);
      return { locked: true, retryAfterSeconds: lockSeconds, attempts: maxFailures };
    }
    return { locked: false, retryAfterSeconds: 0, attempts: maxFailures - 1 - memRes.remaining };
  }
}

export async function clearAuthFailures(scope: string, identifier: string): Promise<void> {
  const failKey = REDIS_KEYS.fail(scope, identifier);
  const lockKey = REDIS_KEYS.lockout(scope, identifier);
  memoryBuckets.delete(failKey);
  memoryLocks.delete(lockKey);
  try {
    const redis = getRedis();
    await redis.del(failKey, lockKey);
  } catch {
    // Best-effort clear when Redis recovers
  }
}

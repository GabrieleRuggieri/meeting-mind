import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import {
  RATE_LIMIT_ANALYZE_PER_DAY,
  RATE_LIMIT_PARSE_FILE_PER_DAY,
  RATE_LIMIT_PREFIX,
  RATE_LIMIT_WINDOW,
} from "@/lib/security/constants";
import { logSecurityEvent } from "@/lib/security/logger";

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
  configured: boolean;
}

type LimiterKind = "analyze" | "parseFile";

function isUpstashConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

const limiters = new Map<LimiterKind, Ratelimit>();

function getLimiter(kind: LimiterKind): Ratelimit | null {
  if (!isUpstashConfigured()) {
    return null;
  }

  const existing = limiters.get(kind);
  if (existing) {
    return existing;
  }

  const redis = Redis.fromEnv();
  const prefix =
    kind === "analyze"
      ? RATE_LIMIT_PREFIX.analyze
      : RATE_LIMIT_PREFIX.parseFile;
  const limit =
    kind === "analyze"
      ? RATE_LIMIT_ANALYZE_PER_DAY
      : RATE_LIMIT_PARSE_FILE_PER_DAY;

  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(limit, RATE_LIMIT_WINDOW),
    prefix,
    analytics: true,
  });

  limiters.set(kind, limiter);
  return limiter;
}

/** In-memory fallback — development only when Upstash is not configured */
const devBuckets = new Map<string, { count: number; resetAt: number }>();

function checkDevRateLimit(
  identifier: string,
  kind: LimiterKind
): RateLimitResult {
  const limit =
    kind === "analyze"
      ? RATE_LIMIT_ANALYZE_PER_DAY
      : RATE_LIMIT_PARSE_FILE_PER_DAY;
  const key = `${kind}:${identifier}`;
  const now = Date.now();
  const windowMs = 24 * 60 * 60 * 1000;

  const bucket = devBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    devBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      success: true,
      limit,
      remaining: limit - 1,
      reset: now + windowMs,
      configured: false,
    };
  }

  if (bucket.count >= limit) {
    return {
      success: false,
      limit,
      remaining: 0,
      reset: bucket.resetAt,
      configured: false,
    };
  }

  bucket.count += 1;
  return {
    success: true,
    limit,
    remaining: limit - bucket.count,
    reset: bucket.resetAt,
    configured: false,
  };
}

export async function checkRateLimit(
  kind: LimiterKind,
  userId: string
): Promise<RateLimitResult> {
  const identifier = `user:${userId}`;
  const limiter = getLimiter(kind);
  const limit =
    kind === "analyze"
      ? RATE_LIMIT_ANALYZE_PER_DAY
      : RATE_LIMIT_PARSE_FILE_PER_DAY;

  if (!limiter) {
    if (process.env.NODE_ENV === "production") {
      logSecurityEvent("ratelimit.redis_missing", { kind }, "error");
      return {
        success: false,
        limit,
        remaining: 0,
        reset: Date.now(),
        configured: false,
      };
    }

    logSecurityEvent(
      "ratelimit.dev_fallback",
      { kind, identifier: identifier.slice(0, 12) },
      "info"
    );
    return checkDevRateLimit(identifier, kind);
  }

  const result = await limiter.limit(identifier);

  if (!result.success) {
    logSecurityEvent("ratelimit.exceeded", {
      kind,
      identifier: identifier.slice(0, 12),
    });
  }

  return {
    success: result.success,
    limit: result.limit,
    remaining: result.remaining,
    reset: result.reset,
    configured: true,
  };
}

export function rateLimitHeaders(result: RateLimitResult): HeadersInit {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(Math.max(0, result.remaining)),
    "X-RateLimit-Reset": String(result.reset),
  };
}

export function rateLimitExceededMessage(kind: LimiterKind): string {
  const limit =
    kind === "analyze"
      ? RATE_LIMIT_ANALYZE_PER_DAY
      : RATE_LIMIT_PARSE_FILE_PER_DAY;

  if (kind === "analyze") {
    return `Hai raggiunto il limite di ${limit} analisi giornaliere gratuite. Riprova domani.`;
  }

  return `Hai raggiunto il limite di ${limit} upload giornalieri. Riprova domani.`;
}

export function isRateLimitConfigured(): boolean {
  return isUpstashConfigured();
}

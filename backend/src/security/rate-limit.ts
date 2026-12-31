import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { getClientIp } from './audit.ts';
import { sendFailure } from './errors.ts';

export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
  message?: string;
  disabled?: boolean;
}

const activeStores = new Set<Map<string, number[]>>();

/**
 * Clears all in-memory sliding-window rate limit buckets (intended for integration tests).
 */
export function resetRateLimits(): void {
  for (const store of activeStores) {
    store.clear();
  }
}

/**
 * Creates an in-memory sliding-window rate limiter middleware returning 429 + Retry-After.
 */
export function createRateLimiter(options: RateLimiterOptions): RequestHandler {
  const {
    windowMs,
    max,
    keyPrefix,
    message = 'Too many requests. Please wait before trying again.',
    disabled = false,
  } = options;

  const hitsByKey = new Map<string, number[]>();
  activeStores.add(hitsByKey);

  return (req: Request, res: Response, next: NextFunction): void => {
    if (disabled) {
      next();
      return;
    }

    const now = Date.now();
    const windowStart = now - windowMs;
    const ip = getClientIp(req);
    const bucketKey = `${keyPrefix}:${ip}`;

    const existing = hitsByKey.get(bucketKey) ?? [];
    const activeTimestamps = existing.filter((ts) => ts > windowStart);

    if (activeTimestamps.length >= max) {
      const oldestTimestamp = activeTimestamps[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestTimestamp + windowMs - now) / 1000),
      );
      hitsByKey.set(bucketKey, activeTimestamps);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('X-RateLimit-Reset', String(Math.ceil((oldestTimestamp + windowMs) / 1000)));
      sendFailure(res, 429, 'RATE_LIMIT_EXCEEDED', message);
      return;
    }

    activeTimestamps.push(now);
    hitsByKey.set(bucketKey, activeTimestamps);

    // Opportunistic sweep to keep unbounded key growth in check under heavy IP churn.
    if (hitsByKey.size > 5000) {
      for (const [key, timestamps] of hitsByKey.entries()) {
        const recent = timestamps.filter((ts) => ts > windowStart);
        if (recent.length === 0) {
          hitsByKey.delete(key);
        } else {
          hitsByKey.set(key, recent);
        }
      }
    }

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - activeTimestamps.length)));
    next();
  };
}

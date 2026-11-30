import { NextRequest } from 'next/server';
import { AppError } from './errors';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || '127.0.0.1';
}

export function enforceRateLimit(
  req: NextRequest,
  keyPrefix: string,
  maxRequests: number,
  windowMs: number
) {
  // Skip rate limiting during automated integration test runs
  if (process.env.DISABLE_RATE_LIMIT === 'true') return;

  const ip = getClientIp(req);
  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= maxRequests) {
    throw new AppError(
      'Too many requests. Please wait a moment and try again.',
      429,
      'RATE_LIMIT_EXCEEDED'
    );
  }

  existing.count += 1;
}

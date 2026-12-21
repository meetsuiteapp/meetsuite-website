import { createHash } from 'node:crypto';
import { prisma } from './prisma';
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

/**
 * Simple in-memory rate limiter (per process). Suitable for dev and single-instance deploys.
 */
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
    if (buckets.size > 10_000) for (const [id, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(id);
    const existing = buckets.get(key);
    if (!existing || now >= existing.resetAt) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return { ok: true };
    }
    if (existing.count >= limit) {
        const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
        return { ok: false, retryAfterSec };
    }
    existing.count += 1;
    return { ok: true };
}

/** Shared atomic PostgreSQL bucket for serverless production instances; fail closed on outage. */
export async function sharedRateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    if (process.env.NODE_ENV !== 'production') return rateLimit(key, limit, windowMs);
    const digest = createHash('sha256').update(key).digest('hex');
    try {
        const rows = await prisma.$queryRaw<{ count: number; reset_at: Date }[]>`
            INSERT INTO rate_limit_buckets (key, count, reset_at)
            VALUES (${digest}, 1, NOW() + ${windowMs} * INTERVAL '1 millisecond')
            ON CONFLICT (key) DO UPDATE SET
              count = CASE WHEN rate_limit_buckets.reset_at <= NOW() THEN 1 ELSE LEAST(rate_limit_buckets.count + 1, ${limit + 1}) END,
              reset_at = CASE WHEN rate_limit_buckets.reset_at <= NOW() THEN NOW() + ${windowMs} * INTERVAL '1 millisecond' ELSE rate_limit_buckets.reset_at END
            RETURNING count, reset_at`;
        const row = rows[0];
        // Keep the table small without a scheduler: occasionally drop long-expired rows and handoff codes.
        if (Math.random() < 0.01) {
            void prisma.$executeRaw`DELETE FROM rate_limit_buckets WHERE reset_at < NOW() - INTERVAL '1 day'`.catch(() => undefined);
            void prisma.$executeRaw`DELETE FROM desktop_handoffs WHERE expires_at < NOW() - INTERVAL '1 hour'`.catch(() => undefined);
        }
        return row.count <= limit ? { ok: true } : { ok: false, retryAfterSec: Math.max(1, Math.ceil((row.reset_at.getTime() - Date.now()) / 1000)) };
    } catch { return { ok: false, retryAfterSec: 30 }; }
}

export function rateLimitResponse(retryAfterSec: number): { status: number; body: { error: string } } {
    return {
        status: 429,
        body: { error: `Too many requests. Try again in ${retryAfterSec} seconds.` },
    };
}

/** Test helper — clears in-memory state between tests. */
export function _resetRateLimitStoreForTests(): void {
    buckets.clear();
}

import { afterEach, describe, expect, it } from 'vitest';
import { _resetRateLimitStoreForTests, rateLimit } from '@/lib/rate-limit';

afterEach(() => {
    _resetRateLimitStoreForTests();
});

describe('rateLimit', () => {
    it('allows requests under the limit', () => {
        const now = 1_000_000;
        expect(rateLimit('k', 3, 60_000, now).ok).toBe(true);
        expect(rateLimit('k', 3, 60_000, now + 1).ok).toBe(true);
        expect(rateLimit('k', 3, 60_000, now + 2).ok).toBe(true);
    });

    it('blocks when limit exceeded until window resets', () => {
        const now = 2_000_000;
        expect(rateLimit('k2', 2, 10_000, now).ok).toBe(true);
        expect(rateLimit('k2', 2, 10_000, now + 1).ok).toBe(true);
        const blocked = rateLimit('k2', 2, 10_000, now + 2);
        expect(blocked.ok).toBe(false);
        if (!blocked.ok) {
            expect(blocked.retryAfterSec).toBeGreaterThan(0);
        }
        expect(rateLimit('k2', 2, 10_000, now + 10_001).ok).toBe(true);
    });
});
import { describe, expect, it } from 'vitest';
import {
    normalizePlan,
    planLabel,
    PLAN_MONTHLY_CALL_LIMIT,
    usageMeterWidth,
    usagePeriodResetsInDays,
} from '@/lib/plans';

describe('plans', () => {
    it('normalizes unknown plans to free', () => {
        expect(normalizePlan('enterprise')).toBe('free');
        expect(planLabel('free')).toBe('Free');
    });

    it('computes usage meter width with a cap', () => {
        expect(usageMeterWidth(1, 3)).toBe('33%');
        expect(usageMeterWidth(10, 3)).toBe('100%');
    });

    it('exposes monthly call limits', () => {
        expect(PLAN_MONTHLY_CALL_LIMIT.pro).toBe(40);
    });

    it('counts days until usage reset', () => {
        const start = new Date('2026-01-01T00:00:00Z');
        const now = new Date('2026-01-20T00:00:00Z');
        expect(usagePeriodResetsInDays(start, now)).toBeGreaterThan(0);
    });
});
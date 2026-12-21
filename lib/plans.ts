export type PlanId = 'free' | 'pro' | 'team';

export const PLAN_MONTHLY_CALL_LIMIT: Record<PlanId, number> = {
    free: 3,
    pro: 40,
    team: 40,
};

/** Monthly STT allowance in seconds (honest plan caps for desktop meter validation). */
export const PLAN_MONTHLY_STT_SECONDS: Record<PlanId, number> = {
    free: 180 * 60,
    pro: 12_000 * 60,
    team: 12_000 * 60,
};

export function normalizePlan(plan: string | null | undefined): PlanId {
    const value = (plan ?? 'free').toLowerCase();
    if (value === 'pro' || value === 'team') return value;
    return 'free';
}

export function planLabel(plan: PlanId): string {
    if (plan === 'pro') return 'Pro';
    if (plan === 'team') return 'Team';
    return 'Free';
}

const USAGE_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

export function usagePeriodResetsInDays(usagePeriodStart: Date, now = new Date()): number {
    const end = usagePeriodStart.getTime() + USAGE_PERIOD_MS;
    const diff = end - now.getTime();
    if (diff <= 0) return 0;
    return Math.ceil(diff / (24 * 60 * 60 * 1000));
}

export function usageMeterWidth(monthlyCallCount: number, limit: number): string {
    if (limit <= 0) return '0%';
    const pct = Math.min(100, Math.round((monthlyCallCount / limit) * 100));
    return `${pct}%`;
}
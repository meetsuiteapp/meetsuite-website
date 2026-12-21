import { type PlanId, normalizePlan } from '@/lib/plans';

export type BillingInterval = 'month' | 'year';

export type RazorpayCredentials = {
    keyId: string;
    keySecret: string;
    webhookSecret: string | null;
};

/** Smallest currency unit — matches Figma USD list prices ($19 / $15 annual per month). */
const FIGMA_USD_AMOUNTS: Record<PlanId, { month: number; year: number }> = {
    free: { month: 0, year: 0 },
    pro: { month: 1900, year: 1500 },
    team: { month: 3900, year: 3100 },
};

const AMOUNT_ENV: Record<PlanId, { month: string; year: string }> = {
    free: { month: '', year: '' },
    pro: { month: 'RAZORPAY_PRO_MONTH_AMOUNT', year: 'RAZORPAY_PRO_YEAR_AMOUNT' },
    team: { month: 'RAZORPAY_TEAM_MONTH_AMOUNT', year: 'RAZORPAY_TEAM_YEAR_AMOUNT' },
};

const PLAN_ID_ENV: Record<PlanId, { month: string; year: string }> = {
    free: { month: '', year: '' },
    pro: { month: 'RAZORPAY_PLAN_PRO_MONTH_ID', year: 'RAZORPAY_PLAN_PRO_YEAR_ID' },
    team: { month: 'RAZORPAY_PLAN_TEAM_MONTH_ID', year: 'RAZORPAY_PLAN_TEAM_YEAR_ID' },
};

function parsePositiveInt(raw: string | undefined, fallback: number): number {
    if (!raw?.trim()) return fallback;
    const n = Number.parseInt(raw.trim(), 10);
    return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function getRazorpayCredentials(): RazorpayCredentials | null {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? '';
    if (!keyId || !keySecret) return null;
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || null;
    return { keyId, keySecret, webhookSecret };
}

export function razorpayNotConfiguredMessage(): string {
    return 'Billing is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local.';
}

export function getRazorpayCurrency(): string {
    const raw = process.env.RAZORPAY_CURRENCY?.trim();
    return raw && /^[A-Z]{3}$/i.test(raw) ? raw.toUpperCase() : 'INR';
}

/**
 * Smallest-unit price for a plan. USD uses the published list prices; any other currency must have
 * its amounts configured explicitly (RAZORPAY_*_AMOUNT), because converting by a guessed rate would
 * charge customers the wrong price. Returns null when the price is not configured.
 */
export function getPlanCheckoutAmount(plan: PlanId, interval: BillingInterval): number | null {
    const figma = FIGMA_USD_AMOUNTS[plan];
    const usd = getRazorpayCurrency() === 'USD';
    const key = interval === 'year' ? AMOUNT_ENV[plan].year : AMOUNT_ENV[plan].month;
    const configured = key ? parsePositiveInt(process.env[key], 0) : 0;
    if (configured > 0) return configured;
    if (!usd) return null;
    return interval === 'year' ? figma.year * 12 : figma.month;
}

export function getRazorpaySubscriptionPlanId(plan: PlanId, interval: BillingInterval): string | null {
    const key = interval === 'year' ? PLAN_ID_ENV[plan].year : PLAN_ID_ENV[plan].month;
    if (!key) return null;
    const id = process.env[key]?.trim();
    return id || null;
}

export function normalizeBillingInterval(raw: string | null | undefined): BillingInterval {
    return raw === 'year' ? 'year' : 'month';
}

export function assertCheckoutPlan(plan: string | undefined): PlanId | null {
    const normalized = normalizePlan(plan);
    if (normalized === 'free') return null;
    return normalized;
}

import { type PlanId, normalizePlan } from '@/lib/plans';

export type BillingInterval = 'month' | 'year';

export type StripeCredentials = {
    secretKey: string;
    publishableKey: string | null;
    webhookSecret: string | null;
};

const FIGMA_USD_AMOUNTS: Record<PlanId, { month: number; year: number }> = {
    free: { month: 0, year: 0 },
    pro: { month: 1900, year: 1500 },
    team: { month: 3900, year: 3100 },
};

export function getStripeCredentials(): StripeCredentials | null {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim() ?? '';
    if (!secretKey) return null;
    const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY?.trim() || null;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim() || null;
    return { secretKey, publishableKey, webhookSecret };
}

export function stripeNotConfiguredMessage(): string {
    return 'Stripe checkout is not configured. Set STRIPE_SECRET_KEY (and STRIPE_PUBLISHABLE_KEY for clients) in .env.local.';
}

export function getStripeCheckoutAmount(plan: PlanId, interval: BillingInterval): number {
    const currency = process.env.STRIPE_CURRENCY?.trim()?.toUpperCase() || 'USD';
    const figma = FIGMA_USD_AMOUNTS[plan];
    const configured = process.env[`STRIPE_${plan.toUpperCase()}_${interval.toUpperCase()}_AMOUNT`];
    if (configured && Number.isSafeInteger(Number(configured)) && Number(configured) > 0) return Number(configured);
    if (currency !== 'USD') throw new Error('Configure exact Stripe amounts for this currency.');
    return interval === 'year' ? figma.year * 12 : figma.month;
}

export function assertStripeCheckoutPlan(raw: unknown): PlanId | null {
    if (typeof raw !== 'string') return null;
    const plan = normalizePlan(raw);
    return plan === 'free' ? null : plan;
}

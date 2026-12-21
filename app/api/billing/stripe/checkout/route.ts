import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { getClientIp } from '@/lib/client-ip';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { createStripeCheckoutSession, StripeApiError } from '@/lib/stripe-api';
import {
    assertStripeCheckoutPlan,
    getStripeCheckoutAmount,
    getStripeCredentials,
    stripeNotConfiguredMessage,
    type BillingInterval,
} from '@/lib/stripe-config';
import { normalizeBillingInterval } from '@/lib/razorpay-config';
import { prisma } from '@/lib/prisma';
import { getSiteUrl } from '@/lib/site-url';

export async function POST(request: NextRequest) {
    if (process.env.STRIPE_CHECKOUT_ENABLED !== '1') {
        return NextResponse.json({ error: 'Stripe checkout is disabled.', status: 'disabled' }, { status: 503 });
    }

    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const ip = getClientIp(request);
    const limited = await rateLimit(`stripe-checkout:${auth.email}:${ip}`, 10, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    const creds = getStripeCredentials();
    if (!creds) {
        return NextResponse.json(
            { error: stripeNotConfiguredMessage(), status: 'not_configured' },
            { status: 503 },
        );
    }

    let body: { plan?: string; interval?: string };
    try {
        body = (await request.json()) as { plan?: string; interval?: string };
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const plan = assertStripeCheckoutPlan(body.plan);
    if (!plan) {
        return NextResponse.json({ error: 'Checkout is only available for Pro or Team plans.' }, { status: 400 });
    }

    const interval = normalizeBillingInterval(body.interval) as BillingInterval;
    const currency = process.env.STRIPE_CURRENCY?.trim()?.toUpperCase() || 'USD';
    const origin = getSiteUrl();

    try {
        const amountCents = getStripeCheckoutAmount(plan, interval);
        const user = await prisma.user.findUnique({ where: { email: auth.email }, select: { id: true } });
        if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
        const session = await createStripeCheckoutSession(creds, {
            amountCents,
            currency,
            customerEmail: auth.email,
            successUrl: `${origin}/account?checkout=stripe_success`,
            cancelUrl: `${origin}/account?checkout=cancelled`,
            metadata: { plan, interval, userId: user.id },
        });
        return NextResponse.json({
            provider: 'stripe',
            sessionId: session.id,
            checkoutUrl: session.url,
            publishableKey: creds.publishableKey,
        });
    } catch (err) {
        if (err instanceof StripeApiError) {
            return NextResponse.json(
                { error: 'Could not start Stripe checkout. Check STRIPE_SECRET_KEY and plan settings.' },
                { status: 502 },
            );
        }
        return NextResponse.json({ error: 'Could not start checkout.' }, { status: 503 });
    }
}

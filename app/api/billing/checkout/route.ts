import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { getClientIp } from '@/lib/client-ip';
import { type PlanId } from '@/lib/plans';
import { prisma } from '@/lib/prisma';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { createRazorpayOrder, createRazorpaySubscription, RazorpayApiError } from '@/lib/razorpay-api';
import {
    assertCheckoutPlan,
    getPlanCheckoutAmount,
    getRazorpayCredentials,
    getRazorpayCurrency,
    getRazorpaySubscriptionPlanId,
    normalizeBillingInterval,
    razorpayNotConfiguredMessage,
} from '@/lib/razorpay-config';

const VALID_CHECKOUT_PLANS: PlanId[] = ['pro', 'team'];

export async function POST(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const ip = getClientIp(request);
    const limited = await rateLimit(`checkout:${auth.email}:${ip}`, 10, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    let body: { plan?: string; interval?: string };
    try {
        body = (await request.json()) as { plan?: string; interval?: string };
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const plan = assertCheckoutPlan(body.plan);
    if (!plan || !VALID_CHECKOUT_PLANS.includes(plan)) {
        return NextResponse.json({ error: 'Checkout is only available for Pro or Team plans.' }, { status: 400 });
    }

    const creds = getRazorpayCredentials();
    if (!creds) {
        return NextResponse.json(
            {
                error: razorpayNotConfiguredMessage(),
                status: 'not_configured',
            },
            { status: 503 },
        );
    }

    const interval = normalizeBillingInterval(body.interval);
    const currency = getRazorpayCurrency();
    const amount = getPlanCheckoutAmount(plan, interval);

    try {
        const user = await prisma.user.findUnique({
            where: { email: auth.email },
            select: { id: true, plan: true, name: true, email: true, razorpayCustomerId: true },
        });
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const notes = {
            userId: user.id,
            plan,
            interval,
            email: user.email,
        };

        const subscriptionPlanId = getRazorpaySubscriptionPlanId(plan, interval);
        if (subscriptionPlanId) {
            const totalCount = interval === 'year' ? 1 : 12;
            const subscription = await createRazorpaySubscription(creds, {
                planId: subscriptionPlanId,
                totalCount,
                notes,
                customerId: user.razorpayCustomerId,
            });
            return NextResponse.json({
                keyId: creds.keyId,
                subscriptionId: subscription.id,
                amount: amount ?? 0,
                currency,
                plan,
                interval,
                mode: 'subscription' as const,
                prefill: {
                    name: user.name ?? user.email.split('@')[0],
                    email: user.email,
                },
            });
        }

        // One-time orders need an explicit price; subscriptions are priced by their Razorpay plan.
        if (amount === null) {
            return NextResponse.json(
                { error: `Pricing for ${currency} is not configured. Set the RAZORPAY_*_AMOUNT values.`, status: 'not_configured' },
                { status: 503 },
            );
        }
        const receipt = `ms_${user.id}_${Date.now()}`;
        const order = await createRazorpayOrder(creds, {
            amount,
            currency,
            receipt,
            notes,
        });

        return NextResponse.json({
            keyId: creds.keyId,
            orderId: order.id,
            amount,
            currency,
            plan,
            interval,
            mode: 'order' as const,
            prefill: {
                name: user.name ?? user.email.split('@')[0],
                email: user.email,
            },
        });
    } catch (err) {
        if (err instanceof RazorpayApiError) {
            return NextResponse.json(
                { error: 'Could not start checkout. Check Razorpay credentials and plan settings.' },
                { status: 503 },
            );
        }
        return NextResponse.json({ error: 'Could not start checkout.' }, { status: 503 });
    }
}
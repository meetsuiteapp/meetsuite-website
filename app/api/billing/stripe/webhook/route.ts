import { NextRequest, NextResponse } from 'next/server';
import { getStripeCredentials } from '@/lib/stripe-config';
import { verifyStripeSignature } from '@/lib/stripe-webhook';
import { upgradeUserPlanFromBilling } from '@/lib/billing-upgrade';

export async function POST(request: NextRequest) {
    if (process.env.STRIPE_CHECKOUT_ENABLED !== '1') {
        return NextResponse.json({ error: 'Stripe webhooks are disabled.' }, { status: 503 });
    }

    const creds = getStripeCredentials();
    if (!creds?.webhookSecret) {
        return NextResponse.json(
            { error: 'Stripe webhook secret is not configured (STRIPE_WEBHOOK_SECRET).' },
            { status: 503 },
        );
    }

    const signature = request.headers.get('stripe-signature');
    if (!signature) {
        return NextResponse.json({ error: 'Missing Stripe-Signature header.' }, { status: 400 });
    }

    const body = await request.text();
    if (!body) {
        return NextResponse.json({ error: 'Empty webhook body.' }, { status: 400 });
    }

    if (body.length > 1_000_000 || !verifyStripeSignature(body, signature, creds.webhookSecret)) return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
    try {
        const event = JSON.parse(body);
        if (event.type !== 'invoice.paid') return NextResponse.json({ ok: true, ignored: true });
        const invoice = event.data.object;
        const subscriptionId = invoice.subscription || invoice.parent?.subscription_details?.subscription;
        if (!subscriptionId || invoice.status !== 'paid') return NextResponse.json({ ok: true, ignored: true });
        const response = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`, { headers: { Authorization: `Bearer ${creds.secretKey}` }, signal: AbortSignal.timeout(15_000) });
        if (!response.ok) throw new Error('Subscription unavailable');
        const subscription = await response.json();
        const { userId, plan } = subscription.metadata || {};
        if (!userId || !['pro', 'team'].includes(plan)) throw new Error('Missing account metadata');
        const periodEnd = subscription.current_period_end || subscription.items?.data?.[0]?.current_period_end;
        if (!Number.isFinite(periodEnd)) throw new Error('Missing paid period');
        await upgradeUserPlanFromBilling(userId, plan, null, { id: `stripe:${invoice.id}`, paidAt: new Date(event.created * 1000), expiresAt: new Date(periodEnd * 1000) });
        return NextResponse.json({ ok: true });
    } catch { return NextResponse.json({ error: 'Could not apply payment. Delivery will be retried.' }, { status: 503 }); }
}

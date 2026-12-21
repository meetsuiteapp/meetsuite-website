import { NextRequest, NextResponse } from 'next/server';
import { fulfillRazorpayPayment } from '@/lib/billing-payment';
import { getRazorpayCredentials } from '@/lib/razorpay-config';
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay-signature';

type RazorpayWebhookPayload = {
    event?: string;
    payload?: {
        payment?: { entity?: { id?: string; order_id?: string; notes?: Record<string, string> } };
        subscription?: { entity?: { id?: string; notes?: Record<string, string> } };
    };
};

export async function POST(request: NextRequest) {
    const creds = getRazorpayCredentials();
    if (!creds?.webhookSecret) {
        return NextResponse.json(
            { error: 'Webhook is not configured. Set RAZORPAY_WEBHOOK_SECRET in .env.local.' },
            { status: 503 },
        );
    }

    const signature = request.headers.get('x-razorpay-signature')?.trim() ?? '';
    const rawBody = await request.text();

    if (!verifyRazorpayWebhookSignature(rawBody, signature, creds.webhookSecret)) {
        return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
    }

    let payload: RazorpayWebhookPayload;
    try {
        payload = JSON.parse(rawBody) as RazorpayWebhookPayload;
    } catch {
        return NextResponse.json({ error: 'Invalid webhook JSON.' }, { status: 400 });
    }

    const event = payload.event ?? '';
    const handledEvents = new Set(['payment.captured', 'subscription.charged']);
    if (!handledEvents.has(event)) {
        return NextResponse.json({ ok: true, ignored: true });
    }

    try {
        const paymentId = payload.payload?.payment?.entity?.id;
        if (!paymentId) throw new Error('Missing captured payment');
        await fulfillRazorpayPayment(paymentId);
        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json({ error: 'Could not apply plan from webhook.' }, { status: 503 });
    }
}

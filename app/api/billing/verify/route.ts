import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { getClientIp } from '@/lib/client-ip';
import { fulfillRazorpayPayment } from '@/lib/billing-payment';
import { planLabel } from '@/lib/plans';
import { prisma } from '@/lib/prisma';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { getRazorpayCredentials, razorpayNotConfiguredMessage } from '@/lib/razorpay-config';
import {
    verifyRazorpayPaymentSignature,
    verifyRazorpaySubscriptionPaymentSignature,
} from '@/lib/razorpay-signature';

type VerifyBody = {
    razorpay_payment_id?: string;
    razorpay_order_id?: string;
    razorpay_signature?: string;
    razorpay_subscription_id?: string;
};

export async function POST(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const ip = getClientIp(request);
    const limited = await rateLimit(`billing-verify:${auth.email}:${ip}`, 20, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    const creds = getRazorpayCredentials();
    if (!creds) {
        return NextResponse.json({ error: razorpayNotConfiguredMessage(), status: 'not_configured' }, { status: 503 });
    }

    let body: VerifyBody;
    try {
        body = (await request.json()) as VerifyBody;
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const paymentId = body.razorpay_payment_id?.trim() ?? '';
    const orderId = body.razorpay_order_id?.trim() ?? '';
    const subscriptionId = body.razorpay_subscription_id?.trim() ?? '';
    const signature = body.razorpay_signature?.trim() ?? '';

    if (!paymentId || !signature || (!orderId && !subscriptionId)) {
        return NextResponse.json({ error: 'Payment verification payload is incomplete.' }, { status: 400 });
    }

    const valid = orderId
        ? verifyRazorpayPaymentSignature(orderId, paymentId, signature, creds.keySecret)
        : verifyRazorpaySubscriptionPaymentSignature(paymentId, subscriptionId, signature, creds.keySecret);
    if (!valid) {
        return NextResponse.json({ error: 'Payment signature could not be verified.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
        where: { email: auth.email },
        select: { id: true },
    });
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const plan = await fulfillRazorpayPayment(paymentId, user.id);
        return NextResponse.json({
            ok: true,
            plan: planLabel(plan),
            planId: plan,
        });
    } catch {
        return NextResponse.json({ error: 'Could not update your plan after payment.' }, { status: 503 });
    }
}

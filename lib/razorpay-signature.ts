import { createHmac, timingSafeEqual } from 'node:crypto';

function safeEqualHex(a: string, b: string): boolean {
    try {
        const bufA = Buffer.from(a, 'utf8');
        const bufB = Buffer.from(b, 'utf8');
        if (bufA.length !== bufB.length) return false;
        return timingSafeEqual(bufA, bufB);
    } catch {
        return false;
    }
}

/**
 * Verifies Razorpay Checkout payment signature (order_id|payment_id).
 */
export function verifyRazorpayPaymentSignature(
    orderId: string,
    paymentId: string,
    signature: string,
    keySecret: string,
): boolean {
    if (!orderId.trim() || !paymentId.trim() || !signature.trim() || !keySecret.trim()) {
        return false;
    }
    const expected = createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
    return safeEqualHex(expected, signature.trim());
}

/** Subscription Checkout: `payment_id|subscription_id`. */
export function verifyRazorpaySubscriptionPaymentSignature(
    paymentId: string,
    subscriptionId: string,
    signature: string,
    keySecret: string,
): boolean {
    if (!subscriptionId.trim() || !paymentId.trim() || !signature.trim() || !keySecret.trim()) {
        return false;
    }
    const expected = createHmac('sha256', keySecret).update(`${paymentId}|${subscriptionId}`).digest('hex');
    return safeEqualHex(expected, signature.trim());
}

/**
 * Verifies Razorpay webhook `X-Razorpay-Signature` (HMAC of raw body).
 */
export function verifyRazorpayWebhookSignature(rawBody: string, signatureHeader: string, webhookSecret: string): boolean {
    if (!rawBody || !signatureHeader.trim() || !webhookSecret.trim()) {
        return false;
    }
    const expected = createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    return safeEqualHex(expected, signatureHeader.trim());
}
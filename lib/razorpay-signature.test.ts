import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
    verifyRazorpayPaymentSignature,
    verifyRazorpaySubscriptionPaymentSignature,
    verifyRazorpayWebhookSignature,
} from '@/lib/razorpay-signature';

describe('razorpay signature helpers', () => {
    const secret = 'test_key_secret';

    it('verifies a valid payment signature', () => {
        const orderId = 'order_abc';
        const paymentId = 'pay_xyz';
        const signature = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
        expect(verifyRazorpayPaymentSignature(orderId, paymentId, signature, secret)).toBe(true);
    });

    it('rejects tampered payment signatures', () => {
        expect(verifyRazorpayPaymentSignature('order_abc', 'pay_xyz', 'deadbeef', secret)).toBe(false);
        expect(verifyRazorpayPaymentSignature('', 'pay_xyz', 'sig', secret)).toBe(false);
    });

    it('verifies subscription payment signatures', () => {
        const paymentId = 'pay_sub';
        const subscriptionId = 'sub_abc';
        const signature = createHmac('sha256', secret).update(`${paymentId}|${subscriptionId}`).digest('hex');
        expect(verifyRazorpaySubscriptionPaymentSignature(paymentId, subscriptionId, signature, secret)).toBe(true);
    });

    it('verifies webhook body signatures', () => {
        const body = '{"event":"payment.captured"}';
        const signature = createHmac('sha256', 'whsec').update(body).digest('hex');
        expect(verifyRazorpayWebhookSignature(body, signature, 'whsec')).toBe(true);
        expect(verifyRazorpayWebhookSignature(body, 'bad', 'whsec')).toBe(false);
    });
});
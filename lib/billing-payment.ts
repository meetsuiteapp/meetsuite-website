import { getRazorpayCredentials } from './razorpay-config';
import { upgradeUserPlanFromBilling } from './billing-upgrade';

/** Verify the captured payment AND its server-created order/subscription owner. */
export async function fulfillRazorpayPayment(paymentId: string, expectedUserId?: string) {
    const creds = getRazorpayCredentials();
    if (!creds || !/^pay_[A-Za-z0-9]+$/.test(paymentId)) throw new Error('Invalid payment');
    async function read(path: string) {
        const response = await fetch(`https://api.razorpay.com/v1/${path}`, { headers: { Authorization: `Basic ${Buffer.from(`${creds!.keyId}:${creds!.keySecret}`).toString('base64')}` }, signal: AbortSignal.timeout(15_000) });
        if (!response.ok) throw new Error('Payment verification unavailable');
        return response.json();
    }
    const payment = await read(`payments/${encodeURIComponent(paymentId)}`);
    if (payment.status !== 'captured' || !payment.order_id || payment.amount_refunded > 0) throw new Error('Payment is not captured');
    const order = await read(`orders/${encodeURIComponent(payment.order_id)}`);
    let reference = order;
    if (payment.invoice_id) {
        const invoice = await read(`invoices/${encodeURIComponent(payment.invoice_id)}`);
        if (invoice.subscription_id) reference = await read(`subscriptions/${encodeURIComponent(invoice.subscription_id)}`);
    }
    const notes = reference.notes;
    if (!notes?.userId || !['pro', 'team'].includes(notes.plan) || !['month', 'year'].includes(notes.interval) || (expectedUserId && notes.userId !== expectedUserId)) throw new Error('Payment belongs to a different account');
    if (order.amount !== payment.amount || order.currency !== payment.currency) throw new Error('Payment amount mismatch');
    const paidAt = new Date(payment.created_at * 1000);
    const expiresAt = reference.current_end ? new Date(reference.current_end * 1000) : new Date(paidAt.getTime() + (notes.interval === 'year' ? 365 : 30) * 86400_000);
    return upgradeUserPlanFromBilling(notes.userId, notes.plan, null, { id: `razorpay:${paymentId}`, paidAt, expiresAt });
}

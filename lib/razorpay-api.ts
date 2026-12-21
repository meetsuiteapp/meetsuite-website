import type { RazorpayCredentials } from '@/lib/razorpay-config';

export class RazorpayApiError extends Error {
    constructor(
        readonly status: number,
        message = 'Razorpay API request failed',
    ) {
        super(message);
        this.name = 'RazorpayApiError';
    }
}

function basicAuth(creds: RazorpayCredentials): string {
    return Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64');
}

async function razorpayPost<T>(creds: RazorpayCredentials, path: string, body: unknown): Promise<T> {
    const res = await fetch(`https://api.razorpay.com/v1${path}`, {
        method: 'POST',
        headers: {
            Authorization: `Basic ${basicAuth(creds)}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
    });
    if (!res.ok) {
        throw new RazorpayApiError(res.status);
    }
    return (await res.json()) as T;
}

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string };

export async function createRazorpayOrder(
    creds: RazorpayCredentials,
    params: {
        amount: number;
        currency: string;
        receipt: string;
        notes: Record<string, string>;
    },
): Promise<RazorpayOrder> {
    return razorpayPost<RazorpayOrder>(creds, '/orders', {
        amount: params.amount,
        currency: params.currency,
        receipt: params.receipt.slice(0, 40),
        notes: params.notes,
    });
}

export type RazorpaySubscription = { id: string; status: string; plan_id: string };

export async function createRazorpaySubscription(
    creds: RazorpayCredentials,
    params: {
        planId: string;
        totalCount: number;
        notes: Record<string, string>;
        customerId?: string | null;
    },
): Promise<RazorpaySubscription> {
    const body: Record<string, unknown> = {
        plan_id: params.planId,
        customer_notify: 1,
        total_count: params.totalCount,
        notes: params.notes,
    };
    if (params.customerId) {
        body.customer_id = params.customerId;
    }
    return razorpayPost<RazorpaySubscription>(creds, '/subscriptions', body);
}
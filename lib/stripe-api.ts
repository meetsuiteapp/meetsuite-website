import type { StripeCredentials } from '@/lib/stripe-config';

export class StripeApiError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = 'StripeApiError';
    }
}

export async function createStripeCheckoutSession(
    creds: StripeCredentials,
    params: {
        amountCents: number;
        currency: string;
        customerEmail: string;
        successUrl: string;
        cancelUrl: string;
        metadata: Record<string, string>;
    },
): Promise<{ id: string; url: string | null }> {
    const body = new URLSearchParams({
        mode: 'subscription',
        customer_email: params.customerEmail,
        success_url: params.successUrl,
        cancel_url: params.cancelUrl,
        'line_items[0][price_data][currency]': params.currency.toLowerCase(),
        'line_items[0][price_data][product_data][name]': 'MeetSuite subscription',
        'line_items[0][price_data][unit_amount]': String(params.amountCents),
        'line_items[0][quantity]': '1',
        'line_items[0][price_data][recurring][interval]': params.metadata.interval === 'year' ? 'year' : 'month',
    });
    for (const [key, value] of Object.entries(params.metadata)) {
        body.set(`metadata[${key}]`, value);
        body.set(`subscription_data[metadata][${key}]`, value);
    }

    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        signal: AbortSignal.timeout(15_000),
        headers: {
            Authorization: `Bearer ${creds.secretKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
    });

    const payload = (await response.json().catch(() => null)) as {
        id?: string;
        url?: string;
        error?: { message?: string };
    } | null;

    if (!response.ok) {
        throw new StripeApiError(payload?.error?.message ?? 'Stripe checkout failed', response.status);
    }
    if (!payload?.id) {
        throw new StripeApiError('Stripe checkout returned no session id', response.status);
    }
    return { id: payload.id, url: payload.url ?? null };
}

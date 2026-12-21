import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/billing/checkout/route';

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    findUser: vi.fn(),
    createOrder: vi.fn(),
    createSubscription: vi.fn(),
}));

vi.mock('@/lib/dev-api-auth', () => ({ authenticateDevApiRequest: mocks.auth }));
vi.mock('@/lib/prisma', () => ({
    prisma: { user: { findUnique: mocks.findUser } },
}));
vi.mock('@/lib/razorpay-api', () => ({
    createRazorpayOrder: mocks.createOrder,
    createRazorpaySubscription: mocks.createSubscription,
    RazorpayApiError: class RazorpayApiError extends Error {
        status = 502;
    },
}));

beforeEach(() => {
    mocks.auth.mockReset();
    mocks.findUser.mockReset();
    mocks.createOrder.mockReset();
    mocks.createSubscription.mockReset();
    mocks.auth.mockReturnValue({ ok: true, email: 'buyer@example.com', via: 'cookie' });
    mocks.findUser.mockResolvedValue({
        id: 'user_1',
        plan: 'free',
        name: 'Buyer',
        email: 'buyer@example.com',
        razorpayCustomerId: null,
    });
    mocks.createOrder.mockResolvedValue({ id: 'order_test', amount: 1900, currency: 'USD', status: 'created' });
    vi.unstubAllEnvs();
});

afterEach(() => vi.unstubAllEnvs());

const request = (body: unknown) =>
    new NextRequest('http://localhost/api/billing/checkout', {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json' },
    });

it('returns 503 when Razorpay keys are missing', async () => {
    const response = await POST(request({ plan: 'pro', interval: 'month' }));
    expect(response.status).toBe(503);
    expect((await response.json()).status).toBe('not_configured');
    expect(mocks.createOrder).not.toHaveBeenCalled();
});

it('rejects invalid plans', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test');
    vi.stubEnv('RAZORPAY_KEY_SECRET', 'secret');
    const response = await POST(request({ plan: 'free' }));
    expect(response.status).toBe(400);
});

it('creates an order and returns checkout payload', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test');
    vi.stubEnv('RAZORPAY_KEY_SECRET', 'secret');
    vi.stubEnv('RAZORPAY_CURRENCY', 'USD');
    const response = await POST(request({ plan: 'pro', interval: 'month' }));
    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.keyId).toBe('rzp_test');
    expect(json.orderId).toBe('order_test');
    expect(json.mode).toBe('order');
    expect(mocks.createOrder).toHaveBeenCalled();
});

it('uses subscription checkout when plan id env is set', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test');
    vi.stubEnv('RAZORPAY_KEY_SECRET', 'secret');
    vi.stubEnv('RAZORPAY_PLAN_PRO_MONTH_ID', 'plan_pro_month');
    mocks.createSubscription.mockResolvedValue({ id: 'sub_test', status: 'created', plan_id: 'plan_pro_month' });
    const response = await POST(request({ plan: 'pro', interval: 'month' }));
    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.subscriptionId).toBe('sub_test');
    expect(json.mode).toBe('subscription');
    expect(mocks.createOrder).not.toHaveBeenCalled();
});
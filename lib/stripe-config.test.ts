import { describe, expect, it, vi } from 'vitest';
import { getStripeCredentials, stripeNotConfiguredMessage } from './stripe-config';

describe('stripe-config', () => {
    it('returns null without STRIPE_SECRET_KEY', () => {
        vi.stubEnv('STRIPE_SECRET_KEY', '');
        expect(getStripeCredentials()).toBeNull();
        expect(stripeNotConfiguredMessage()).toMatch(/STRIPE_SECRET_KEY/);
    });

    it('exposes credentials when env is set', () => {
        vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x');
        vi.stubEnv('STRIPE_PUBLISHABLE_KEY', 'pk_test_x');
        expect(getStripeCredentials()?.secretKey).toBe('sk_test_x');
    });
});
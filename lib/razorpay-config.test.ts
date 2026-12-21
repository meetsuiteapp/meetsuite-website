import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPlanCheckoutAmount } from './razorpay-config';

describe('getPlanCheckoutAmount', () => {
    afterEach(() => vi.unstubAllEnvs());

    it('uses list prices in USD', () => {
        vi.stubEnv('RAZORPAY_CURRENCY', 'USD');
        expect(getPlanCheckoutAmount('pro', 'month')).toBe(1900);
        expect(getPlanCheckoutAmount('pro', 'year')).toBe(1500 * 12);
    });

    it('never guesses a price in another currency', () => {
        vi.stubEnv('RAZORPAY_CURRENCY', 'INR');
        expect(getPlanCheckoutAmount('pro', 'month')).toBeNull();
        expect(getPlanCheckoutAmount('team', 'year')).toBeNull();
    });

    it('uses explicitly configured amounts in any currency', () => {
        vi.stubEnv('RAZORPAY_CURRENCY', 'INR');
        vi.stubEnv('RAZORPAY_PRO_MONTH_AMOUNT', '149900');
        expect(getPlanCheckoutAmount('pro', 'month')).toBe(149900);
    });
});

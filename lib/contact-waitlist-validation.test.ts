import { describe, expect, it } from 'vitest';
import { validateEmail } from '@/lib/auth-route';

describe('marketing form validation', () => {
    it('accepts valid emails for contact and waitlist', () => {
        expect(validateEmail('you@company.com')).toBe(true);
        expect(validateEmail('bad@')).toBe(false);
    });
});
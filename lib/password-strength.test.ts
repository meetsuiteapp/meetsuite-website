import { describe, expect, it } from 'vitest';
import { passwordMeetsSignupRules, passwordScore } from '@/lib/password-strength';

describe('password-strength', () => {
    it('scores longer mixed passwords higher', () => {
        expect(passwordScore('short')).toBeLessThanOrEqual(1);
        expect(passwordScore('Longer1!')).toBeGreaterThanOrEqual(2);
    });

    it('enforces signup minimum rules', () => {
        expect(passwordMeetsSignupRules('abcdefgh')).toBe(false);
        expect(passwordMeetsSignupRules('Abcdefgh1')).toBe(true);
    });
});
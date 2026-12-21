import { describe, expect, it } from 'vitest';
import { validateChangePasswordInput, validateProfileName } from '@/lib/auth-form-validation';

describe('auth form validation', () => {
    it('validates profile names', () => {
        expect(validateProfileName('a')).toBe('Enter your name.');
        expect(validateProfileName('  Sam  ')).toBeNull();
    });

    it('validates change-password fields', () => {
        expect(validateChangePasswordInput('', 'Abcdef12')).toBe('Enter your current password.');
        expect(validateChangePasswordInput('old', 'short')).toBe(
            'Use 8+ characters with a mix of letters and numbers.',
        );
        expect(validateChangePasswordInput('oldpass1', 'Newpass1')).toBeNull();
    });
});
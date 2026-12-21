import { describe, expect, it } from 'vitest';
import { buildDevResetUrl, generatePasswordResetToken, hashResetToken } from '@/lib/password-reset';

describe('password reset tokens', () => {
    it('hashes tokens consistently', () => {
        const { raw, hash } = generatePasswordResetToken();
        expect(hashResetToken(raw)).toBe(hash);
        expect(hashResetToken('other')).not.toBe(hash);
    });

    it('builds dev reset URLs', () => {
        const url = buildDevResetUrl('http://localhost:3000/', 'abc123');
        expect(url).toBe('http://localhost:3000/reset-password?token=abc123');
    });
});

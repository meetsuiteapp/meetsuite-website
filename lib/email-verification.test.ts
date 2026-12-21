import { describe, expect, it } from 'vitest';
import {
    buildDevVerifyEmailUrl,
    generateEmailVerificationToken,
    hashEmailVerificationToken,
} from '@/lib/email-verification';

describe('email verification tokens', () => {
    it('hashes consistently', () => {
        const { raw, hash } = generateEmailVerificationToken();
        expect(hashEmailVerificationToken(raw)).toBe(hash);
    });

    it('builds dev verify URL', () => {
        const url = buildDevVerifyEmailUrl('http://localhost:3000', 'tok');
        expect(url).toContain('/api/auth/verify-email?token=tok');
    });
});
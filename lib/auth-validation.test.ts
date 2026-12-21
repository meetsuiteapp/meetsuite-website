import { describe, expect, it } from 'vitest';
import { loginBodySchema, signupBodySchema } from '@/lib/auth-validation';

describe('auth zod schemas', () => {
    it('accepts valid login', () => {
        const parsed = loginBodySchema.safeParse({
            email: 'you@company.com',
            password: 'secret',
            remember: true,
        });
        expect(parsed.success).toBe(true);
    });

    it('rejects invalid login email', () => {
        const parsed = loginBodySchema.safeParse({ email: 'bad', password: 'x' });
        expect(parsed.success).toBe(false);
    });

    it('rejects weak signup password', () => {
        const parsed = signupBodySchema.safeParse({
            name: 'Sam',
            email: 'sam@company.com',
            password: 'short',
        });
        expect(parsed.success).toBe(false);
    });
});
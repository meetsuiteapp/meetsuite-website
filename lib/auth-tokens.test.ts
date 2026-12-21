import { describe, expect, it } from 'vitest';
import { generateOpaqueToken, hashIp, hashToken, tokensEqual } from '@/lib/auth-tokens';

describe('auth tokens', () => {
    it('hashes tokens deterministically', () => {
        const raw = 'test-token-value';
        expect(hashToken(raw)).toBe(hashToken(raw));
        expect(hashToken('other')).not.toBe(hashToken(raw));
    });

    it('generates unique opaque tokens', () => {
        const a = generateOpaqueToken();
        const b = generateOpaqueToken();
        expect(a).not.toBe(b);
        expect(a.length).toBeGreaterThan(20);
    });

    it('compares tokens in constant time shape', () => {
        expect(tokensEqual('abc', 'abc')).toBe(true);
        expect(tokensEqual('abc', 'abd')).toBe(false);
    });

    it('hashes ip with pepper', () => {
        const h1 = hashIp('127.0.0.1', 'secret');
        const h2 = hashIp('127.0.0.1', 'other');
        expect(h1).not.toBe(h2);
    });
});
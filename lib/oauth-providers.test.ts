import { afterEach, describe, expect, it } from 'vitest';
import {
    oauthConfigured,
    oauthNotConfiguredMessage,
    oauthProviderLabel,
    parseOAuthProvider,
} from '@/lib/oauth-providers';

const ENV_KEYS = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'MICROSOFT_CLIENT_ID', 'MICROSOFT_CLIENT_SECRET'];

afterEach(() => {
    for (const key of ENV_KEYS) {
        delete process.env[key];
    }
});

describe('oauth providers', () => {
    it('parses supported providers', () => {
        expect(parseOAuthProvider('google')).toBe('google');
        expect(parseOAuthProvider('microsoft')).toBe('microsoft');
        expect(parseOAuthProvider('apple')).toBeNull();
    });

    it('detects missing configuration', () => {
        expect(oauthConfigured('google')).toBe(false);
        expect(oauthNotConfiguredMessage('google')).toContain('GOOGLE_CLIENT_ID');
        expect(oauthProviderLabel('microsoft')).toBe('Microsoft');
    });

    it('detects when env vars are set', () => {
        process.env.GOOGLE_CLIENT_ID = 'id';
        process.env.GOOGLE_CLIENT_SECRET = 'secret';
        expect(oauthConfigured('google')).toBe(true);
    });
});
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateDeepgramEnvConfig } from './deepgram-env-config';

afterEach(() => vi.unstubAllEnvs());

describe('validateDeepgramEnvConfig', () => {
    it('rejects missing API key', () => {
        delete process.env.DEEPGRAM_API_KEY;
        expect(validateDeepgramEnvConfig()).toEqual({ ok: false, reason: 'DEEPGRAM_API_KEY is not set' });
    });

    it('accepts configured key', () => {
        vi.stubEnv('DEEPGRAM_API_KEY', 'abcdefghijklmnopqrst');
        vi.stubEnv('DEEPGRAM_USE_AUTH_GRANT', '1');
        expect(validateDeepgramEnvConfig()).toEqual({
            ok: true,
            useAuthGrant: true,
            model: null,
        });
    });
});
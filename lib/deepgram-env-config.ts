export type DeepgramEnvConfigResult =
    | { ok: true; useAuthGrant: boolean; model: string | null }
    | { ok: false; reason: string };

/** Validate server Deepgram env without exposing secrets. */
export function validateDeepgramEnvConfig(): DeepgramEnvConfigResult {
    const apiKey = process.env.DEEPGRAM_API_KEY?.trim();
    if (!apiKey) {
        return { ok: false, reason: 'DEEPGRAM_API_KEY is not set' };
    }
    if (apiKey.length < 16) {
        return { ok: false, reason: 'DEEPGRAM_API_KEY appears too short' };
    }
    const grant = process.env.DEEPGRAM_USE_AUTH_GRANT?.trim().toLowerCase();
    const useAuthGrant = grant === '1' || grant === 'true' || grant === 'yes';
    const model = process.env.DEEPGRAM_STT_MODEL?.trim() || null;
    return { ok: true, useAuthGrant, model };
}
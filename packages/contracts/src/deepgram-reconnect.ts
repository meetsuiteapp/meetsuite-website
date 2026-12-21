/** Bounded Deepgram live WebSocket reconnect — Wave 1 desktop defaults. */

export const DEEPGRAM_LIVE_RECONNECT_MAX_ATTEMPTS = 5;
export const DEEPGRAM_LIVE_RECONNECT_BASE_MS = 500;
export const DEEPGRAM_LIVE_RECONNECT_MAX_MS = 8_000;
/** Ring buffer cap for in-flight audio during reconnect (minimal gap vs backlog replay). */
export const DEEPGRAM_LIVE_RECONNECT_AUDIO_BUFFER_MAX = 6;

export function reconnectBackoffMs(attempt: number): number {
    const capped = Math.min(
        DEEPGRAM_LIVE_RECONNECT_MAX_MS,
        DEEPGRAM_LIVE_RECONNECT_BASE_MS * 2 ** Math.max(0, attempt),
    );
    return capped + Math.floor(Math.random() * 200);
}

export function parseDeepgramReconnectMaxAttempts(
    value: string | undefined,
): number {
    if (!value?.trim()) return DEEPGRAM_LIVE_RECONNECT_MAX_ATTEMPTS;
    const n = Number.parseInt(value, 10);
    if (!Number.isFinite(n) || n < 0 || n > 20) return DEEPGRAM_LIVE_RECONNECT_MAX_ATTEMPTS;
    return n;
}

export function isRetriableDeepgramLiveError(reason: unknown): boolean {
    // Browser CloseEvent fields are non-enumerable, so JSON.stringify loses them.
    if (reason && typeof reason === 'object' && 'code' in reason) {
        const code = (reason as { code?: unknown }).code;
        if (typeof code === 'number' && [1001, 1005, 1006, 1011, 1012, 1013].includes(code)) return true;
        if (code === 1008) return false; // Authorization/policy failures need action, not a retry loop.
    }
    const text = normalizeDeepgramErrorText(reason);
    if (!text) return false;
    if (/\b429\b/.test(text) || /rate\s*limit/i.test(text)) return true;
    if (/NET-0*\d+/i.test(text)) return true;
    if (/ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN/i.test(text)) return true;
    if (/network|socket|websocket/i.test(text) && /(closed|error|fail|reset)/i.test(text)) {
        return true;
    }
    return false;
}

function normalizeDeepgramErrorText(reason: unknown): string {
    if (reason == null) return '';
    if (typeof reason === 'string') return reason;
    if (reason instanceof Error) return `${reason.name} ${reason.message}`;
    if (typeof reason === 'object') {
        const record = reason as Record<string, unknown>;
        const parts = [
            record.type,
            record.message,
            record.description,
            record.err_msg,
            record.error,
            record.reason,
        ]
            .filter((v) => typeof v === 'string')
            .join(' ');
        if (parts) return parts;
        try {
            return JSON.stringify(reason);
        } catch {
            return String(reason);
        }
    }
    return String(reason);
}

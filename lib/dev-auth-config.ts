import { assertAuthConfigured, getAuthConfig, getAuthSecret } from '@/lib/auth-config';

/** @deprecated Prefer `getAuthConfig` / `assertAuthConfigured`. */
export function getDevAuthConfig() {
    const cfg = getAuthConfig();
    return {
        cookieName: cfg.legacySessionCookieName,
        secret: cfg.secret,
        databaseUrl: cfg.databaseUrl,
        tokenTtlMs: cfg.desktopTokenTtlMs,
        sessionTtlMs: cfg.sessionTtlMs,
    };
}

/** @deprecated Prefer `assertAuthConfigured`. */
export function assertDevAuthConfigured(): { ok: true } | { ok: false; reason: string } {
    return assertAuthConfigured();
}

export { getAuthSecret };
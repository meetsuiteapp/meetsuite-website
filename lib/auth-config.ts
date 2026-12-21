const SESSION_COOKIE = 'ms_session';
const REFRESH_COOKIE = 'ms_refresh';
const LEGACY_SESSION_COOKIE = 'ms_dev_web_session';
const REFRESH_PATH = '/api/auth/refresh';

export function getAuthSecret(): string {
    const primary = process.env.AUTH_TOKEN_SECRET?.trim();
    if (primary && primary.length >= 16) return primary;
    return process.env.DEV_AUTH_SECRET?.trim() ?? '';
}

export function getAuthConfig() {
    const secret = getAuthSecret();
    const databaseUrl = process.env.DATABASE_URL?.trim() ?? '';

    return {
        secret,
        databaseUrl,
        sessionCookieName: SESSION_COOKIE,
        refreshCookieName: REFRESH_COOKIE,
        legacySessionCookieName: LEGACY_SESSION_COOKIE,
        refreshCookiePath: REFRESH_PATH,
        /** Short-lived access session (remember=false). */
        accessTtlMs: Number(process.env.AUTH_ACCESS_TTL_MS || 24 * 60 * 60 * 1000),
        /** Extended session when remember=true. */
        sessionTtlMs: Number(
            process.env.AUTH_SESSION_TTL_MS || process.env.DEV_AUTH_SESSION_TTL_MS || 7 * 24 * 60 * 60 * 1000,
        ),
        refreshTtlMs: Number(process.env.AUTH_REFRESH_TTL_MS || 30 * 24 * 60 * 60 * 1000),
        /** Desktop handoff opaque token TTL (HMAC). */
        desktopTokenTtlMs: Number(process.env.DEV_AUTH_TOKEN_TTL_MS || 24 * 60 * 60 * 1000),
        bcryptCost: Number(process.env.AUTH_BCRYPT_COST || 12),
    };
}

export function assertAuthConfigured(): { ok: true } | { ok: false; reason: string } {
    const cfg = getAuthConfig();
    if (!cfg.databaseUrl) {
        return {
            ok: false,
            reason: 'Set DATABASE_URL in MeetSuite Website .env.local (see .env.example). Start Postgres with `npm run db:up` from repo root.',
        };
    }
    if (!cfg.secret || cfg.secret.length < 16) {
        return {
            ok: false,
            reason: 'Set DEV_AUTH_SECRET or AUTH_TOKEN_SECRET (min 16 chars) in MeetSuite Website .env.local.',
        };
    }
    return { ok: true };
}

export function devLoginRouteEnabled(): boolean {
    if (process.env.NODE_ENV === 'production') return false;
    if (process.env.DEV_LOGIN_ENABLED === '1') return true;
    return true;
}

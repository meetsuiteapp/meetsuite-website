/** Deep link host segment: `businesssuite://auth-callback?...` */
export const DESKTOP_AUTH_CALLBACK_HOST = 'auth-callback';

/** Query params handed to the desktop after web sign-in (dev / Phase 2 PKCE). */
export interface DesktopAuthCallbackQuery {
    token: string;
    email: string;
}

/**
 * Opaque desktop session material from the web API (dev).
 * Phase 2: PASETO or PKCE-bound access token in OS keychain — not electron-store.
 */
export interface DevDesktopSessionTokenPayload {
    email: string;
    issuedAt: number;
    expiresAt: number;
    kind: 'dev-opaque';
}

export interface ParsedDesktopAuthCallback {
    query: DesktopAuthCallbackQuery;
    scheme: string;
}

export function buildDesktopAuthDeepLink(
    params: DesktopAuthCallbackQuery,
    scheme: string = 'businesssuite',
): string {
    const url = new URL(`${scheme}://${DESKTOP_AUTH_CALLBACK_HOST}`);
    url.searchParams.set('token', params.token);
    url.searchParams.set('email', params.email);
    return url.href;
}

/**
 * Parse `businesssuite://auth-callback?token=...&email=...` (and Windows argv variants).
 */
export function parseDesktopAuthCallbackUrl(
    rawUrl: string,
    expectedScheme: string = 'businesssuite',
): ParsedDesktopAuthCallback | null {
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;

    try {
        const url = new URL(trimmed);
        if (url.protocol !== `${expectedScheme}:`) return null;

        const hostOk =
            url.hostname === DESKTOP_AUTH_CALLBACK_HOST ||
            url.pathname === `/${DESKTOP_AUTH_CALLBACK_HOST}` ||
            url.pathname === '//auth-callback';

        if (!hostOk) return null;

        const token = url.searchParams.get('token')?.trim() ?? '';
        const email = url.searchParams.get('email')?.trim() ?? '';
        if (!token || !email) return null;

        return {
            scheme: expectedScheme,
            query: { token, email },
        };
    } catch {
        return null;
    }
}
import type { NextRequest } from 'next/server';
import { assertAuthConfigured, getAuthConfig } from '@/lib/auth-config';
import { verifyDevDesktopToken } from '@/lib/dev-auth-crypto';
import { resolveSessionFromRequest } from '@/lib/auth-session-db';
import { resolveDesktopToken } from '@/lib/desktop-auth';

export type DevApiAuthResult =
    | { ok: true; email: string; via: 'cookie' | 'bearer' }
    | { ok: false; status: number; error: string };

/**
 * Web session cookie (browser) or desktop Bearer token (Electron).
 */
export async function authenticateDevApiRequest(request: NextRequest): Promise<DevApiAuthResult> {
    const configured = assertAuthConfigured();
    if (!configured.ok) {
        return { ok: false, status: 503, error: configured.reason };
    }

    const cfg = getAuthConfig();
    const authHeader = request.headers.get('authorization')?.trim() ?? '';
    if (authHeader.toLowerCase().startsWith('bearer ')) {
        const token = authHeader.slice(7).trim();
        if (token.startsWith('msd_')) {
            try {
                const row = await resolveDesktopToken(token);
                return row ? { ok: true, email: row.user.email, via: 'bearer' } : { ok: false, status: 401, error: 'Sign in again.' };
            } catch { return { ok: false, status: 503, error: 'Could not validate session.' }; }
        }
        if (process.env.NODE_ENV === 'production') return { ok: false, status: 401, error: 'Sign in using the current desktop app.' };
        const payload = verifyDevDesktopToken(token, cfg.secret);
        if (!payload) {
            return { ok: false, status: 401, error: 'Invalid or expired desktop token' };
        }
        return { ok: true, email: payload.email, via: 'bearer' };
    }

    try {
        const resolved = await resolveSessionFromRequest(request);
        if (!resolved) {
            return { ok: false, status: 401, error: 'Unauthorized' };
        }
        return { ok: true, email: resolved.user.email, via: 'cookie' };
    } catch {
        return { ok: false, status: 503, error: 'Could not resolve session' };
    }
}

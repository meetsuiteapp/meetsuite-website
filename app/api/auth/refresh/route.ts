import { NextRequest, NextResponse } from 'next/server';
import { getAuthConfig } from '@/lib/auth-config';
import { writeAuthAuditLog } from '@/lib/auth-audit';
import { authConfigErrorResponse } from '@/lib/auth-route';
import {
    attachSessionCookies,
    clearSessionCookiesOnResponse,
    clientIpHash,
    rotateRefreshToken,
} from '@/lib/auth-session-db';
import { getClientIp } from '@/lib/client-ip';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;

    const ip = getClientIp(request);
    const limited = await rateLimit(`refresh:${ip}`, 30, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    const cfg = getAuthConfig();
    const refreshRaw = request.cookies.get(cfg.refreshCookieName)?.value;
    if (!refreshRaw) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ipHash = clientIpHash(ip);
    const userAgent = request.headers.get('user-agent');
    const result = await rotateRefreshToken(refreshRaw, { userAgent, ipHash });

    if (!result.ok) {
        if (result.reason === 'reuse') {
            const response = NextResponse.json({ error: 'Session revoked' }, { status: 401 });
            clearSessionCookiesOnResponse(response);
            await writeAuthAuditLog('logout', { ipHash });
            return response;
        }
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const response = NextResponse.json({ success: true });
    attachSessionCookies(
        response,
        { sessionToken: result.sessionToken, refreshToken: result.refreshToken },
        result.remember,
    );
    return response;
}
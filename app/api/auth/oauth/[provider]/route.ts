import { NextRequest, NextResponse } from 'next/server';
import { authConfigErrorResponse } from '@/lib/auth-route';
import { getClientIp } from '@/lib/client-ip';
import {
    oauthConfigured,
    oauthNotConfiguredMessage,
    oauthProviderLabel,
    parseOAuthProvider,
} from '@/lib/oauth-providers';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { beginOAuth } from '@/lib/oauth-flow';

type RouteContext = { params: Promise<{ provider: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;

    const { provider: rawProvider } = await context.params;
    const provider = parseOAuthProvider(rawProvider);
    if (!provider) {
        return NextResponse.json({ error: 'Unknown sign-in provider.' }, { status: 404 });
    }

    const ip = getClientIp(request);
    const limited = await rateLimit(`oauth:${ip}`, 20, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    if (!oauthConfigured(provider)) {
        return NextResponse.json(
            {
                error: oauthNotConfiguredMessage(provider),
                provider,
                status: 'not_configured',
            },
            { status: 501 },
        );
    }

    try {
        const body = await request.json().catch(() => ({}));
        const next = typeof body.next === 'string' && body.next.startsWith('/desktop-callback?') && body.next.length < 400 ? body.next : '/account';
        const flow = await beginOAuth(provider, next);
        const response = NextResponse.json({ url: flow.url }, { headers: { 'Cache-Control': 'no-store' } });
        response.cookies.set('ms_oauth', flow.cookie, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth/oauth', maxAge: 600 });
        return response;
    } catch { return NextResponse.json({ error: 'Could not start sign-in.' }, { status: 503 }); }
}

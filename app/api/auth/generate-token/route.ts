import { NextRequest, NextResponse } from 'next/server';
import { assertAuthConfigured, getAuthConfig } from '@/lib/auth-config';
import { writeAuthAuditLog } from '@/lib/auth-audit';
import { issueDevDesktopToken } from '@/lib/dev-auth-crypto';
import { clientIpHash, resolveSessionFromRequest } from '@/lib/auth-session-db';
import { corsHeadersForRequest } from '@/lib/cors';
import { getClientIp } from '@/lib/client-ip';

/**
 * POST /api/auth/generate-token
 *
 * Desktop handoff token (HMAC opaque blob). Prefer POST /api/auth/desktop-handoff (same contract).
 */
export async function OPTIONS(request: NextRequest) {
    const cors = corsHeadersForRequest(request);
    if (!cors) return new NextResponse(null, { status: 204 });
    return new NextResponse(null, { status: 204, headers: cors });
}

export async function POST(request: NextRequest) {
    if (process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'Use desktop authorization code exchange.' }, { status: 410 });
    const cors = corsHeadersForRequest(request);

    const configured = assertAuthConfigured();
    if (!configured.ok) {
        return NextResponse.json(
            { error: configured.reason },
            { status: 503, headers: cors ?? undefined },
        );
    }

    const resolved = await resolveSessionFromRequest(request);
    if (!resolved) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: cors ?? undefined });
    }

    const cfg = getAuthConfig();
    const { token } = issueDevDesktopToken(resolved.user.email, cfg.secret, cfg.desktopTokenTtlMs);

    const ipHash = clientIpHash(getClientIp(request));
    await writeAuthAuditLog('desktop_handoff', { userId: resolved.user.id, ipHash });

    const response = NextResponse.json({
        success: true,
        token,
        email: resolved.user.email,
    });

    if (cors) {
        for (const [key, value] of Object.entries(cors)) {
            response.headers.set(key, value);
        }
    }

    return response;
}

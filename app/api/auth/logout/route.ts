import { NextRequest, NextResponse } from 'next/server';
import { writeAuthAuditLog } from '@/lib/auth-audit';
import { clientIpHash, revokeSessionFromRequest } from '@/lib/auth-session-db';
import { clearSessionCookieOnResponse } from '@/lib/web-session';
import { getClientIp } from '@/lib/client-ip';

export async function POST(request: NextRequest) {
    const ipHash = clientIpHash(getClientIp(request));
    const userId = await revokeSessionFromRequest(request);

    const response = NextResponse.json({ success: true });
    clearSessionCookieOnResponse(response);

    if (userId) {
        await writeAuthAuditLog('logout', { userId, ipHash });
    }

    return response;
}
import { NextRequest, NextResponse } from 'next/server';
import { devLoginRouteEnabled } from '@/lib/auth-config';
import { signInWithPassword } from '@/lib/auth-route';
import { loginBodySchema, zodErrorMessage } from '@/lib/auth-validation';
import { getClientIp } from '@/lib/client-ip';
import { corsHeadersForRequest } from '@/lib/cors';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';

export async function OPTIONS(request: NextRequest) {
    const cors = corsHeadersForRequest(request);
    if (!cors) return new NextResponse(null, { status: 204 });
    return new NextResponse(null, { status: 204, headers: cors });
}

export async function POST(request: NextRequest) {
    const cors = corsHeadersForRequest(request);

    if (!devLoginRouteEnabled()) {
        return NextResponse.json(
            { error: 'Dev login is disabled in production. Use POST /api/auth/login.' },
            { status: 404, headers: cors ?? undefined },
        );
    }

    const ip = getClientIp(request);
    const limited = await rateLimit(`login:${ip}`, 20, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json({ ...body }, { status, headers: cors ?? undefined });
    }

    let json: unknown;
    try {
        json = await request.json();
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: cors ?? undefined });
    }

    const parsed = loginBodySchema.safeParse(json);
    if (!parsed.success) {
        return NextResponse.json(
            { error: zodErrorMessage(parsed.error) },
            { status: 400, headers: cors ?? undefined },
        );
    }

    const { email, password, remember } = parsed.data;
    const response = await signInWithPassword(request, email, password, remember !== false);

    if (cors) {
        for (const [key, value] of Object.entries(cors)) {
            response.headers.set(key, value);
        }
    }

    return response;
}
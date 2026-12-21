import { NextRequest, NextResponse } from 'next/server';
import { verifyEmailWithToken } from '@/lib/auth-route';
import { verifyEmailQuerySchema, zodErrorMessage } from '@/lib/auth-validation';
import { getClientIp } from '@/lib/client-ip';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request: NextRequest) {
    const ip = getClientIp(request);
    const limited = await rateLimit(`verify-email:${ip}`, 20, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    const raw = request.nextUrl.searchParams.get('token') ?? '';
    const parsed = verifyEmailQuerySchema.safeParse({ token: raw });
    if (!parsed.success) {
        return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 });
    }

    return verifyEmailWithToken(parsed.data.token);
}

export async function POST(request: NextRequest) {
    const ip = getClientIp(request);
    const limited = await rateLimit(`verify-email:${ip}`, 20, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    let json: unknown;
    try {
        json = await request.json();
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = verifyEmailQuerySchema.safeParse(json);
    if (!parsed.success) {
        return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 });
    }

    return verifyEmailWithToken(parsed.data.token);
}
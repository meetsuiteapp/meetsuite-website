import { NextRequest, NextResponse } from 'next/server';
import { authConfigErrorResponse, signUpWithPassword } from '@/lib/auth-route';
import { signupBodySchema, zodErrorMessage } from '@/lib/auth-validation';
import { getClientIp } from '@/lib/client-ip';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;

    const ip = getClientIp(request);
    const limited = await rateLimit(`signup:${ip}`, 10, 15 * 60 * 1000);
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

    const parsed = signupBodySchema.safeParse(json);
    if (!parsed.success) {
        return NextResponse.json({ error: zodErrorMessage(parsed.error) }, { status: 400 });
    }

    const { name, email, password } = parsed.data;
    return signUpWithPassword(request, name, email, password);
}
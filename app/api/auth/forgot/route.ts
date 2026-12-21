import { NextRequest, NextResponse } from 'next/server';
import { authConfigErrorResponse, validateEmail } from '@/lib/auth-route';
import { getClientIp } from '@/lib/client-ip';
import { buildDevResetUrl, generatePasswordResetToken } from '@/lib/password-reset';
import { prisma } from '@/lib/prisma';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { emailDeliveryConfigured, sendAccountEmail } from '@/lib/transactional-email';

export async function POST(request: NextRequest) {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;
    if (process.env.NODE_ENV === 'production' && !emailDeliveryConfigured()) return NextResponse.json({ error: 'Account email delivery is temporarily unavailable.' }, { status: 503 });

    const ip = getClientIp(request);
    const limited = await rateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    let body: { email?: string };
    try {
        body = (await request.json()) as { email?: string };
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const email = body.email?.trim().toLowerCase() ?? '';
    if (!validateEmail(email)) {
        return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    let devResetLink: string | undefined;

    try {
        const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
        });

        if (user) {
            const { raw, hash, expiresAt } = generatePasswordResetToken();
            await prisma.passwordResetToken.create({
                data: {
                    userId: user.id,
                    tokenHash: hash,
                    expiresAt,
                },
            });

            if (process.env.NODE_ENV === 'production') await sendAccountEmail(email, 'reset', raw);
            else {
                const origin =
                    process.env.MEETSUITE_WEB_ORIGIN?.trim() ||
                    request.nextUrl.origin ||
                    'http://localhost:3000';
                devResetLink = buildDevResetUrl(origin, raw);
            }
        }
    } catch {
        return NextResponse.json(
            { error: 'Database unavailable. Is Postgres running (`npm run db:up`)?' },
            { status: 503 },
        );
    }

    const payload: { success: true; email: string; devResetLink?: string } = { success: true, email };
    if (devResetLink) {
        payload.devResetLink = devResetLink;
    }

    return NextResponse.json(payload);
}

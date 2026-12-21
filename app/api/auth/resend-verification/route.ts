import { NextRequest, NextResponse } from 'next/server';
import { authConfigErrorResponse, validateEmail } from '@/lib/auth-route';
import { getClientIp } from '@/lib/client-ip';
import { generateEmailVerificationToken } from '@/lib/email-verification';
import { prisma } from '@/lib/prisma';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { emailDeliveryConfigured, sendAccountEmail } from '@/lib/transactional-email';

/** Sends a fresh verification link. The reply never reveals whether the address has an account. */
export async function POST(request: NextRequest) {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;
    if (process.env.NODE_ENV === 'production' && !emailDeliveryConfigured()) {
        return NextResponse.json({ error: 'Account email delivery is temporarily unavailable.' }, { status: 503 });
    }

    const limited = await rateLimit(`resend-verification:${getClientIp(request)}`, 5, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    let email = '';
    try {
        const body = (await request.json()) as { email?: unknown };
        email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    if (!validateEmail(email)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });

    // One link per address per window, whatever the caller's IP.
    const perAddress = await rateLimit(`resend-verification-email:${email}`, 3, 60 * 60 * 1000);
    if (perAddress.ok) {
        try {
            const user = await prisma.user.findUnique({ where: { email }, select: { id: true, status: true, emailVerifiedAt: true } });
            if (user && user.status === 'active' && !user.emailVerifiedAt) {
                const { raw, hash, expiresAt } = generateEmailVerificationToken();
                await prisma.emailVerificationToken.create({ data: { userId: user.id, tokenHash: hash, expiresAt } });
                if (process.env.NODE_ENV === 'production') await sendAccountEmail(email, 'verify', raw);
            }
        } catch {
            return NextResponse.json({ error: 'Could not send the email. Please try again.' }, { status: 503 });
        }
    }
    return NextResponse.json({ success: true });
}

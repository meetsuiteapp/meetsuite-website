import { NextRequest, NextResponse } from 'next/server';
import { authConfigErrorResponse, validateEmail } from '@/lib/auth-route';
import { getClientIp } from '@/lib/client-ip';
import { getWebSessionEmail } from '@/lib/web-session';
import { prisma } from '@/lib/prisma';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;

    const ip = getClientIp(request);
    const limited = await rateLimit(`waitlist:${ip}`, 8, 15 * 60 * 1000);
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

    const sessionEmail = await getWebSessionEmail();
    let userId: string | undefined;
    if (sessionEmail) {
        const user = await prisma.user.findUnique({
            where: { email: sessionEmail },
            select: { id: true },
        });
        userId = user?.id;
    }

    try {
        await prisma.waitlistEntry.upsert({
            where: { email },
            create: { email, userId },
            update: { userId },
        });
        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ error: 'Could not join the waitlist. Try again later.' }, { status: 503 });
    }
}
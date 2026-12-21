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
    const limited = await rateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    let body: { name?: string; email?: string; topic?: string; message?: string; consent?: boolean };
    try {
        body = (await request.json()) as {
            name?: string;
            email?: string;
            topic?: string;
            message?: string;
            consent?: boolean;
        };
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const name = body.name?.trim() ?? '';
    const email = body.email?.trim().toLowerCase() ?? '';
    const topic = body.topic?.trim() ?? 'Something else';
    const message = body.message?.trim() ?? '';

    if (name.length < 2) {
        return NextResponse.json({ error: 'Enter your name.' }, { status: 400 });
    }
    if (!validateEmail(email)) {
        return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }
    if (message.length < 10) {
        return NextResponse.json({ error: 'Write at least 10 characters.' }, { status: 400 });
    }
    if (!body.consent) {
        return NextResponse.json({ error: 'Please accept the privacy policy to continue.' }, { status: 400 });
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
        await prisma.contactMessage.create({
            data: { name, email, topic, message, userId },
        });
        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ error: 'Could not send your message. Try again later.' }, { status: 503 });
    }
}
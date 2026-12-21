import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { getClientIp } from '@/lib/client-ip';
import { prisma } from '@/lib/prisma';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';

const MAX_ANSWER_ID_LEN = 120;
const MAX_QUESTION_LEN = 2000;
const MAX_MODE_LEN = 32;

export async function POST(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const ip = getClientIp(request);
    const limited = await rateLimit(`response-feedback:${auth.email}:${ip}`, 120, 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    let body: { answerId?: unknown; rating?: unknown; mode?: unknown; question?: unknown };
    try {
        body = (await request.json()) as typeof body;
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const answerId = typeof body.answerId === 'string' ? body.answerId.trim() : '';
    const rating = body.rating === 'up' || body.rating === 'down' ? body.rating : null;
    const mode = typeof body.mode === 'string' ? body.mode.trim().slice(0, MAX_MODE_LEN) : null;
    const question =
        typeof body.question === 'string' ? body.question.trim().slice(0, MAX_QUESTION_LEN) : null;

    if (!answerId || answerId.length > MAX_ANSWER_ID_LEN || !rating) {
        return NextResponse.json({ error: 'answerId and rating (up|down) are required.' }, { status: 400 });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { email: auth.email },
            select: { id: true },
        });
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const row = await prisma.copilotResponseFeedback.create({
            data: {
                userId: user.id,
                answerId,
                rating,
                mode,
                question,
            },
            select: { id: true },
        });

        return NextResponse.json({ success: true, id: row.id });
    } catch {
        return NextResponse.json({ error: 'Could not save feedback.' }, { status: 503 });
    }
}
import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { extractContextQuickPins } from '@/lib/context-pins-extract';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/client-ip';

const MAX_CONTEXT_CHARS = 64_000;
const MAX_ANSWER_CHARS = 8_000;

export async function POST(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const ip = getClientIp(request);
    const limited = await rateLimit(`context-pins:${auth.email}:${ip}`, 30, 60_000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    let body: { contextText?: unknown; latestAnswer?: unknown };
    try {
        body = (await request.json()) as typeof body;
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const contextText =
        typeof body.contextText === 'string' ? body.contextText.slice(0, MAX_CONTEXT_CHARS) : '';
    const latestAnswer =
        typeof body.latestAnswer === 'string' ? body.latestAnswer.slice(0, MAX_ANSWER_CHARS) : undefined;

    const pins = extractContextQuickPins(contextText, latestAnswer);
    return NextResponse.json({ pins });
}
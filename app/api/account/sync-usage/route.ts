import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { getClientIp } from '@/lib/client-ip';
import { sharedRateLimit as rateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { normalizePlan, PLAN_MONTHLY_CALL_LIMIT, usagePeriodResetsInDays } from '@/lib/plans';
import { prisma } from '@/lib/prisma';
import { normalizeDesktopSessionId } from '@/lib/sync-usage-session-id';

const MAX_SESSION_ROWS = 50;
const MAX_TITLE_LEN = 240;

type SyncSessionInput = {
    title?: unknown;
    durationMin?: unknown;
    startedAt?: unknown;
    status?: unknown;
    desktopSessionId?: unknown;
};

function parseSessionRow(value: unknown): {
    title: string;
    durationMin: number | null;
    startedAt: Date;
    status: string;
    desktopSessionId: string;
} | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const row = value as SyncSessionInput;
    const title = typeof row.title === 'string' ? row.title.trim().slice(0, MAX_TITLE_LEN) : '';
    if (!title) return null;
    const durationMin =
        typeof row.durationMin === 'number' && Number.isFinite(row.durationMin)
            ? Math.max(0, Math.round(row.durationMin))
            : null;
    const startedAt =
        typeof row.startedAt === 'string' && row.startedAt.trim()
            ? new Date(row.startedAt)
            : new Date();
    if (Number.isNaN(startedAt.getTime())) return null;
    const status =
        typeof row.status === 'string' && row.status.trim()
            ? row.status.trim().slice(0, 64)
            : 'completed';
    const desktopSessionId = normalizeDesktopSessionId(row.desktopSessionId, startedAt, title);
    if (!desktopSessionId) return null;
    return { title, durationMin, startedAt, status, desktopSessionId };
}

export async function POST(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const ip = getClientIp(request);
    const limited = await rateLimit(`sync-usage:${auth.email}:${ip}`, 60, 60 * 1000);
    if (!limited.ok) {
        const { status, body } = rateLimitResponse(limited.retryAfterSec);
        return NextResponse.json(body, { status });
    }

    let body: { sessions?: unknown };
    try {
        body = (await request.json()) as { sessions?: unknown };
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    if (!Array.isArray(body.sessions)) {
        return NextResponse.json({ error: 'Expected a sessions array.' }, { status: 400 });
    }
    if (body.sessions.length > MAX_SESSION_ROWS) {
        return NextResponse.json(
            { error: `At most ${MAX_SESSION_ROWS} sessions per sync.` },
            { status: 400 },
        );
    }

    const rows = body.sessions.map(parseSessionRow).filter((row): row is NonNullable<typeof row> => !!row);
    if (rows.length === 0) {
        return NextResponse.json({ error: 'No valid session rows.' }, { status: 400 });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { email: auth.email },
            select: { id: true, plan: true, monthlyCallCount: true, usagePeriodStart: true },
        });
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const plan = normalizePlan(user.plan);
        const callLimit = PLAN_MONTHLY_CALL_LIMIT[plan];

        const result = await prisma.$transaction(async (tx) => {
            let inserted = 0;
            for (const row of rows) {
                const updated = await tx.callSession.updateMany({ where: { userId: user.id, desktopSessionId: row.desktopSessionId, status: { in: ['active', 'completed'] } }, data: { title: row.title, durationMin: row.durationMin, status: 'completed' } });
                if (updated.count) continue;
                if (await tx.callSession.findFirst({ where: { userId: user.id, desktopSessionId: row.desktopSessionId }, select: { id: true } })) continue; // reserved/cancelled/expired: never charged, never re-created
                if (process.env.NODE_ENV === 'production') continue; // Starts are metered server-side.
                const created = await tx.callSession.createMany({
                    data: [
                        {
                            userId: user.id,
                            desktopSessionId: row.desktopSessionId,
                            title: row.title,
                            durationMin: row.durationMin,
                            status: row.status,
                            startedAt: row.startedAt,
                        },
                    ],
                    skipDuplicates: true,
                });
                inserted += created.count;
            }

            const updatedUser =
                inserted > 0
                    ? await tx.user.update({
                          where: { id: user.id },
                          data: { monthlyCallCount: { increment: inserted } },
                          select: { monthlyCallCount: true, usagePeriodStart: true },
                      })
                    : await tx.user.findUniqueOrThrow({
                          where: { id: user.id },
                          select: { monthlyCallCount: true, usagePeriodStart: true },
                      });

            return { inserted, user: updatedUser };
        });

        const monthlyCallCount = result.user.monthlyCallCount;
        return NextResponse.json({
            success: true,
            accepted: result.inserted,
            skipped: rows.length - result.inserted,
            monthlyCallCount,
            callLimit,
            callsRemaining: Math.max(0, callLimit - monthlyCallCount),
            resetsInDays: usagePeriodResetsInDays(result.user.usagePeriodStart),
        });
    } catch {
        return NextResponse.json({ error: 'Could not sync usage.' }, { status: 503 });
    }
}

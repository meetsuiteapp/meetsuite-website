import { NextRequest, NextResponse } from 'next/server';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { prisma } from '@/lib/prisma';
import { refreshEntitlements } from '@/lib/account-entitlements';
import { normalizePlan, PLAN_MONTHLY_CALL_LIMIT } from '@/lib/plans';
import { sharedRateLimit } from '@/lib/rate-limit';
import { ACTIVE_MAX_MS, MEETING_ID_PATTERN, RESERVATION_TTL_MS } from '@/lib/meeting-lifecycle';

/**
 * Meeting lifecycle, enforced here and not by the client:
 *   POST   reserve   -> status "reserved" (NOT charged; counts against the cap only until it expires)
 *   PATCH  activate  -> "reserved" becomes "active" and the call is charged exactly once
 *   PATCH  complete  -> "active" becomes "completed"; a never-activated reservation becomes "cancelled"
 * A reservation that is never activated expires on its own and never costs a call, so a failed start
 * needs no client-supplied refund flag and a charged meeting can never be refunded.
 */
async function lockUser(tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0], email: string) {
    await tx.$queryRaw`SELECT id FROM users WHERE email = ${email} FOR UPDATE`;
    return tx.user.findUnique({ where: { email } });
}

export async function POST(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    try {
        const body = await request.json();
        if (typeof body.id !== 'string' || !MEETING_ID_PATTERN.test(body.id)) return NextResponse.json({ error: 'Invalid meeting id.' }, { status: 400 });
        if (!(await sharedRateLimit(`meeting-start:${auth.email}`, 15, 15 * 60_000)).ok) return NextResponse.json({ error: 'Too many meeting starts. Try again shortly.' }, { status: 429 });
        await refreshEntitlements(auth.email);
        const result = await prisma.$transaction(async tx => {
            // Serialize starts for the same account so concurrent windows cannot exceed the cap.
            const user = await lockUser(tx, auth.email);
            if (!user) throw new Error('Account unavailable');
            const now = Date.now();
            await tx.callSession.updateMany({ where: { userId: user.id, status: 'reserved', startedAt: { lt: new Date(now - RESERVATION_TTL_MS) } }, data: { status: 'expired' } });
            // A meeting whose app closed without Stop must not stay "active" forever. It was charged correctly; its
            // transcription time is genuinely unknown, so it is completed without a duration.
            await tx.callSession.updateMany({ where: { userId: user.id, status: 'active', activatedAt: { lt: new Date(now - ACTIVE_MAX_MS) } }, data: { status: 'completed' } });
            const existing = await tx.callSession.findUnique({ where: { userId_desktopSessionId: { userId: user.id, desktopSessionId: body.id } } });
            if (existing) return { ok: existing.status === 'reserved' || existing.status === 'active', reason: 'ended' as const, status: existing.status };
            const pending = await tx.callSession.count({ where: { userId: user.id, status: 'reserved' } });
            if (user.monthlyCallCount + pending >= PLAN_MONTHLY_CALL_LIMIT[normalizePlan(user.plan)]) return { ok: false, reason: 'limit' as const, status: 'none' };
            await tx.callSession.create({ data: { userId: user.id, desktopSessionId: body.id, title: typeof body.title === 'string' ? body.title.slice(0, 240) : 'Meeting', status: 'reserved' } });
            return { ok: true, reason: 'ended' as const, status: 'reserved' };
        });
        if (result.ok) return NextResponse.json({ ok: true, status: result.status });
        return result.reason === 'limit'
            ? NextResponse.json({ error: 'Monthly call limit reached. Check your plan.' }, { status: 402 })
            : NextResponse.json({ error: 'This meeting has already ended.' }, { status: 409 });
    } catch { return NextResponse.json({ error: 'Could not start the meeting.' }, { status: 503 }); }
}

export async function PATCH(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    try {
        const body = await request.json();
        const id = body?.id;
        const action = body?.action === 'activate' ? 'activate' : 'complete';
        if (typeof id !== 'string' || !MEETING_ID_PATTERN.test(id)) return NextResponse.json({ error: 'Invalid meeting id.' }, { status: 400 });
        if (action === 'activate') await refreshEntitlements(auth.email);
        const result = await prisma.$transaction(async tx => {
            const user = await lockUser(tx, auth.email);
            if (!user) return { code: 404 as const };
            const row = await tx.callSession.findUnique({ where: { userId_desktopSessionId: { userId: user.id, desktopSessionId: id } } });
            if (!row) return { code: 404 as const };
            const now = Date.now();
            if (action === 'activate') {
                if (row.status === 'active') return { code: 200 as const, status: 'active' }; // idempotent: never charged twice
                if (row.status !== 'reserved') return { code: 409 as const };
                if (row.startedAt.getTime() < now - RESERVATION_TTL_MS) {
                    await tx.callSession.update({ where: { id: row.id }, data: { status: 'expired' } });
                    return { code: 409 as const };
                }
                if (user.monthlyCallCount >= PLAN_MONTHLY_CALL_LIMIT[normalizePlan(user.plan)]) {
                    await tx.callSession.update({ where: { id: row.id }, data: { status: 'cancelled' } });
                    return { code: 402 as const };
                }
                await tx.callSession.update({ where: { id: row.id }, data: { status: 'active', activatedAt: new Date(now) } });
                await tx.user.update({ where: { id: user.id }, data: { monthlyCallCount: { increment: 1 } } });
                return { code: 200 as const, status: 'active' };
            }
            if (row.status === 'active') {
                const startedMs = (row.activatedAt ?? row.startedAt).getTime();
                const elapsedMs = Math.max(0, Math.min(now, startedMs + ACTIVE_MAX_MS) - startedMs);
                await tx.callSession.update({ where: { id: row.id }, data: { status: 'completed', durationMin: Math.max(1, Math.ceil(elapsedMs / 60_000)), sttSeconds: Math.round(elapsedMs / 1000) } });
                return { code: 200 as const, status: 'completed' };
            }
            if (row.status === 'reserved') {
                await tx.callSession.update({ where: { id: row.id }, data: { status: 'cancelled' } }); // never charged
                return { code: 200 as const, status: 'cancelled' };
            }
            return { code: 200 as const, status: row.status }; // already ended: idempotent
        });
        if (result.code === 404) return NextResponse.json({ error: 'Meeting not found.' }, { status: 404 });
        if (result.code === 409) return NextResponse.json({ error: 'This meeting can no longer be started.' }, { status: 409 });
        if (result.code === 402) return NextResponse.json({ error: 'Monthly call limit reached. Check your plan.' }, { status: 402 });
        return NextResponse.json({ ok: true, status: result.status });
    } catch { return NextResponse.json({ error: 'Could not update the meeting record.' }, { status: 503 }); }
}

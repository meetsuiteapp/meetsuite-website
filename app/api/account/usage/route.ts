import { NextResponse } from 'next/server';
import {
    normalizePlan,
    planLabel,
    PLAN_MONTHLY_CALL_LIMIT,
    PLAN_MONTHLY_STT_SECONDS,
    usageMeterWidth,
    usagePeriodResetsInDays,
} from '@/lib/plans';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { prisma } from '@/lib/prisma';
import type { NextRequest } from 'next/server';
import { refreshEntitlements } from '@/lib/account-entitlements';

export async function GET(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    try {
        await refreshEntitlements(auth.email);
        const user = await prisma.user.findUnique({
            where: { email: auth.email },
            select: {
                id: true,
                email: true,
                name: true,
                plan: true,
                timezone: true,
                monthlyCallCount: true,
                usagePeriodStart: true,
            },
        });

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const plan = normalizePlan(user.plan);
        const callLimit = PLAN_MONTHLY_CALL_LIMIT[plan];

        const recentCalls = await prisma.callSession.findMany({
            where: { userId: user.id },
            orderBy: { startedAt: 'desc' },
            take: 10,
            select: {
                id: true,
                title: true,
                durationMin: true,
                status: true,
                startedAt: true,
            },
        });

        // Transcription used this billing period: sum of server-measured seconds of meetings activated in it.
        const stt = await prisma.callSession.aggregate({
            where: { userId: user.id, activatedAt: { gte: user.usagePeriodStart } },
            _sum: { sttSeconds: true },
        });

        return NextResponse.json({
            email: user.email,
            name: user.name ?? user.email.split('@')[0],
            plan: planLabel(plan),
            planId: plan,
            monthlyCallCount: user.monthlyCallCount,
            callLimit,
            usageMeterWidth: usageMeterWidth(user.monthlyCallCount, callLimit),
            resetsInDays: usagePeriodResetsInDays(user.usagePeriodStart),
            timezone: user.timezone,
            sttMonthlySecondsAllowance: PLAN_MONTHLY_STT_SECONDS[plan],
            sttMonthlySecondsUsed: stt._sum.sttSeconds ?? 0,
            recentCalls: recentCalls.map((call) => ({
                id: call.id,
                title: call.title,
                durationMin: call.durationMin,
                status: call.status,
                startedAt: call.startedAt.toISOString(),
            })),
        });
    } catch {
        return NextResponse.json({ error: 'Could not load usage.' }, { status: 503 });
    }
}

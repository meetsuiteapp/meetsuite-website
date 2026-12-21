import { NextResponse } from 'next/server';
import {
    normalizePlan,
    planLabel,
    PLAN_MONTHLY_CALL_LIMIT,
    usageMeterWidth,
    usagePeriodResetsInDays,
} from '@/lib/plans';
import { getWebSessionUser } from '@/lib/web-session';
import { refreshEntitlements } from '@/lib/account-entitlements';

export async function GET() {
    let user = await getWebSessionUser();
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await refreshEntitlements(user.email);
    user = await getWebSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const plan = normalizePlan(user.plan);
    const callLimit = PLAN_MONTHLY_CALL_LIMIT[plan];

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
    });
}

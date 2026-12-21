import { redirect } from 'next/navigation';
import {
    normalizePlan,
    planLabel,
    PLAN_MONTHLY_CALL_LIMIT,
    usageMeterWidth,
    usagePeriodResetsInDays,
} from '@/lib/plans';
import { getWebSessionUser } from '@/lib/web-session';
import { AccountDashboard } from '@/components/marketing/account-dashboard';

export default async function AccountPage() {
    const user = await getWebSessionUser();
    if (!user) {
        redirect('/login');
    }

    const plan = normalizePlan(user.plan);
    const initial = {
        email: user.email,
        name: user.name ?? user.email.split('@')[0],
        plan: planLabel(plan),
        monthlyCallCount: user.monthlyCallCount,
        callLimit: PLAN_MONTHLY_CALL_LIMIT[plan],
        usageMeterWidth: usageMeterWidth(user.monthlyCallCount, PLAN_MONTHLY_CALL_LIMIT[plan]),
        resetsInDays: usagePeriodResetsInDays(user.usagePeriodStart),
        timezone: user.timezone,
    };

    return <AccountDashboard initial={initial} />;
}
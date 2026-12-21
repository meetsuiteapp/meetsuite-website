import { prisma } from './prisma';
/** Idempotent resets and entitlement expiry, shared by desktop and web reads. */
export async function refreshEntitlements(email: string) {
    await prisma.user.updateMany({ where: { email, usagePeriodStart: { lte: new Date(Date.now() - 30 * 86400_000) } }, data: { monthlyCallCount: 0, usagePeriodStart: new Date() } });
    await prisma.user.updateMany({ where: { email, plan: { not: 'free' }, paidUntil: { lte: new Date() } }, data: { plan: 'free' } });
}

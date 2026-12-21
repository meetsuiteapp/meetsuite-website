import { normalizePlan, type PlanId } from '@/lib/plans';
import { prisma } from '@/lib/prisma';

export async function upgradeUserPlanFromBilling(
    userId: string,
    requestedPlan: string,
    razorpayCustomerId?: string | null,
    payment?: { id: string; paidAt: Date; expiresAt: Date },
): Promise<PlanId> {
    const plan = normalizePlan(requestedPlan);
    if (plan === 'free') {
        throw new Error('Invalid billing plan');
    }

    if (!payment) throw new Error('Verified payment required');
    await prisma.$transaction(async tx => {
        const claimed = await tx.billingEvent.createMany({ data: [{ id: payment.id }], skipDuplicates: true });
        if (!claimed.count) return;
        await tx.user.updateMany({
        where: { id: userId, OR: [{ lastPaymentAt: null }, { lastPaymentAt: { lte: payment.paidAt } }] },
        data: {
            plan,
            lastPaymentAt: payment.paidAt,
            paidUntil: payment.expiresAt,
            ...(razorpayCustomerId ? { razorpayCustomerId } : {}),
        },
        });
    });

    return plan;
}

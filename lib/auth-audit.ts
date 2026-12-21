import { prisma } from '@/lib/prisma';

export type AuthAuditAction =
    | 'login_success'
    | 'login_failed'
    | 'logout'
    | 'signup'
    | 'password_reset'
    | 'email_verified'
    | 'refresh_rotated'
    | 'refresh_reuse_detected'
    | 'desktop_handoff'
    | 'mfa_failed';

export async function writeAuthAuditLog(
    action: AuthAuditAction,
    options: { userId?: string | null; ipHash?: string | null } = {},
): Promise<void> {
    try {
        await prisma.authAuditLog.create({
            data: {
                action,
                userId: options.userId ?? null,
                ipHash: options.ipHash ?? null,
            },
        });
    } catch {
        // Audit must not block auth flows.
    }
}
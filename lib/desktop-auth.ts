import { createHash } from 'node:crypto';
import { generateOpaqueToken, hashToken } from './auth-tokens';
import { prisma } from './prisma';

export const validChallenge = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
export function pkceChallenge(verifier: string): string { return createHash('sha256').update(verifier).digest('base64url'); }

export async function exchangeDesktopCode(code: string, verifier: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(code) || !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return null;
    return prisma.$transaction(async tx => {
        const codeHash = hashToken(code);
        const row = await tx.desktopHandoff.findUnique({ where: { codeHash } });
        if (!row || row.expiresAt.getTime() <= Date.now() || row.challenge !== pkceChallenge(verifier)) return null;
        const user = await tx.user.findUnique({ where: { id: row.userId }, select: { id: true, email: true, status: true, emailVerifiedAt: true } });
        if (!user || user.status !== 'active' || (process.env.NODE_ENV === 'production' && !user.emailVerifiedAt)) return null;
        // Conditional deletion atomically claims the code, including concurrent exchanges.
        const claimed = await tx.desktopHandoff.deleteMany({ where: { codeHash, expiresAt: { gt: new Date() } } });
        if (claimed.count !== 1) return null;
        const token = 'msd_' + generateOpaqueToken();
        const expiresAt = new Date(Date.now() + 30 * 86400_000);
        await tx.authSession.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt, userAgent: 'MeetSuite desktop' } });
        return { token, email: user.email, expiresAt: expiresAt.getTime() };
    });
}

export async function resolveDesktopToken(token: string) {
    if (!/^msd_[A-Za-z0-9_-]{43}$/.test(token)) return null;
    const row = await prisma.authSession.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
    if (!row || row.revokedAt || row.expiresAt.getTime() <= Date.now() || row.user.status !== 'active' || (process.env.NODE_ENV === 'production' && !row.user.emailVerifiedAt)) return null;
    return row;
}

import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { resolveSessionFromRequest } from '@/lib/auth-session-db';
import { prisma } from '@/lib/prisma';
import { sharedRateLimit } from '@/lib/rate-limit';
import { base32, encryptTotp, decryptTotp, validTotpStep } from '@/lib/totp';
import { generateRecoveryCodes, verifyUserMfa } from '@/lib/mfa-auth';
export async function GET(request: NextRequest) {
    const auth = await resolveSessionFromRequest(request);
    if (!auth) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
    const user = await prisma.user.findUnique({ where: { id: auth.user.id }, select: { totpSecret: true } });
    return NextResponse.json({ enabled: Boolean(user?.totpSecret) }, { headers: { 'Cache-Control': 'no-store' } });
}
export async function POST(request: NextRequest) {
    try {
        const auth = await resolveSessionFromRequest(request);
        if (!auth) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
        if (!(await sharedRateLimit(`mfa:${auth.user.id}`, 10, 15 * 60_000)).ok) return NextResponse.json({ error: 'Too many attempts. Try later.' }, { status: 429 });
        const { action, password, code } = await request.json();
        const user = await prisma.user.findUniqueOrThrow({ where: { id: auth.user.id } });
        let recoveryCodes: string[] | undefined;
        if (action === 'begin') {
            if (user.totpSecret) return NextResponse.json({ error: 'Already enabled.' }, { status: 409 });
            if (typeof password !== 'string' || !user.passwordHash || !await bcrypt.compare(password, user.passwordHash)) return NextResponse.json({ error: 'Enter your current password. For a social-only account, set a password using Reset password first.' }, { status: 403 });
            const secret = randomBytes(20);
            await prisma.user.update({ where: { id: user.id }, data: { totpPending: encryptTotp(secret), totpPendingAt: new Date() } });
            return NextResponse.json({ secret: base32(secret) }, { headers: { 'Cache-Control': 'no-store' } });
        }
        if (action === 'enable') {
            if (typeof code !== 'string' || !user.totpPending || !user.totpPendingAt || Date.now() - user.totpPendingAt.getTime() > 600_000) throw new Error('Enrollment expired. Start again.');
            const step = validTotpStep(decryptTotp(user.totpPending), code);
            if (step === null) throw new Error('Invalid code.');
            const recovery = generateRecoveryCodes();
            const changed = await prisma.user.updateMany({ where: { id: user.id, totpSecret: null, totpPending: user.totpPending }, data: { totpSecret: user.totpPending, totpPending: null, totpPendingAt: null, totpLastStep: step, totpRecovery: recovery.hashes } });
            if (!changed.count) throw new Error('Enrollment changed. Start again.');
            recoveryCodes = recovery.codes;
        } else if (action === 'regenerate') {
            if (!user.totpSecret || typeof password !== 'string' || typeof code !== 'string' || !await bcrypt.compare(password, user.passwordHash) || !await verifyUserMfa(user.id, code)) throw new Error('Password or code is incorrect.');
            const recovery = generateRecoveryCodes();
            await prisma.user.update({ where: { id: user.id }, data: { totpRecovery: recovery.hashes } });
            return NextResponse.json({ ok: true, enabled: true, recoveryCodes: recovery.codes }, { headers: { 'Cache-Control': 'no-store' } });
        } else if (action === 'disable') {
            if (typeof password !== 'string' || typeof code !== 'string' || !await bcrypt.compare(password, user.passwordHash) || !await verifyUserMfa(user.id, code)) throw new Error('Password or code is incorrect.');
            await prisma.user.update({ where: { id: user.id }, data: { totpSecret: null, totpLastStep: 0, totpPending: null, totpPendingAt: null, totpRecovery: [] } });
        } else return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
        await prisma.$transaction([
            prisma.authSession.updateMany({ where: { userId: user.id, id: { not: auth.sessionId }, revokedAt: null }, data: { revokedAt: new Date() } }),
            prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
        ]);
        return NextResponse.json({ ok: true, enabled: action === 'enable', ...(recoveryCodes ? { recoveryCodes } : {}) }, { headers: { 'Cache-Control': 'no-store' } });
    } catch { return NextResponse.json({ error: 'Could not update two-step verification. Check your password/code, or restart enrollment if expired.' }, { status: 400 }); }
}

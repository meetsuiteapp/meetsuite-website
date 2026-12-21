import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { authConfigErrorResponse } from '@/lib/auth-route';
import { writeAuthAuditLog } from '@/lib/auth-audit';
import { hashResetToken } from '@/lib/password-reset';
import { passwordMeetsSignupRules } from '@/lib/password-strength';
import { prisma } from '@/lib/prisma';
import { verifyUserMfa } from '@/lib/mfa-auth';
import { sharedRateLimit } from '@/lib/rate-limit';

/** Dev-oriented GET: confirms token is valid (no password change). */
export async function GET(request: NextRequest) {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;

    const raw = request.nextUrl.searchParams.get('token')?.trim() ?? '';
    if (!raw) {
        return NextResponse.json({ error: 'Missing reset token.' }, { status: 400 });
    }

    const tokenHash = hashResetToken(raw);
    const record = await prisma.passwordResetToken.findUnique({
        where: { tokenHash },
        select: { expiresAt: true, usedAt: true },
    });

    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
        return NextResponse.json({ error: 'Invalid or expired reset token.' }, { status: 400 });
    }

    return NextResponse.json({
        valid: true,
        message: 'Token is valid. POST new password to this endpoint to complete reset.',
    });
}

export async function POST(request: NextRequest) {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;

    let body: { token?: string; newPassword?: string; code?: string };
    try {
        body = (await request.json()) as { token?: string; newPassword?: string; code?: string };
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const raw = body.token?.trim() ?? '';
    const newPassword = body.newPassword ?? '';

    if (!raw) {
        return NextResponse.json({ error: 'Missing reset token.' }, { status: 400 });
    }
    if (!passwordMeetsSignupRules(newPassword)) {
        return NextResponse.json(
            { error: 'Use 8+ characters with a mix of letters and numbers.' },
            { status: 400 },
        );
    }

    const tokenHash = hashResetToken(raw);

    try {
        const record = await prisma.passwordResetToken.findUnique({
            where: { tokenHash },
            select: {
                id: true,
                expiresAt: true,
                usedAt: true,
                userId: true,
            },
        });

        if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
            return NextResponse.json({ error: 'Invalid or expired reset token.' }, { status: 400 });
        }

        const owner = await prisma.user.findUnique({ where: { id: record.userId }, select: { totpSecret: true } });
        if (owner?.totpSecret) {
            if (!(await sharedRateLimit(`mfa-reset:${record.userId}`, 10, 15 * 60_000)).ok) {
                return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
            }
            const code = typeof body.code === 'string' ? body.code.trim() : '';
            if (!code) return NextResponse.json({ error: 'Enter the 6-digit code from your authenticator app.', mfaRequired: true }, { status: 400 });
            if (!(await verifyUserMfa(record.userId, code))) {
                await writeAuthAuditLog('mfa_failed', { userId: record.userId });
                return NextResponse.json({ error: 'Incorrect authentication code.', mfaRequired: true }, { status: 400 });
            }
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);
        await prisma.$transaction(async tx => {
            const claim = await tx.passwordResetToken.updateMany({ where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
            if (claim.count !== 1) throw new Error('Token already used');
            await tx.user.update({
                where: { id: record.userId },
                data: { passwordHash },
            });
            await tx.authSession.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } });
            await tx.refreshToken.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } });
        });

        await writeAuthAuditLog('password_reset', { userId: record.userId });

        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ error: 'Could not reset password.' }, { status: 503 });
    }
}

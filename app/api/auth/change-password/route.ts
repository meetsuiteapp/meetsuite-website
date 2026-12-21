import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { validateChangePasswordInput } from '@/lib/auth-form-validation';
import { authenticateDevApiRequest } from '@/lib/dev-api-auth';
import { prisma } from '@/lib/prisma';
import { resolveSessionFromRequest } from '@/lib/auth-session-db';

export async function POST(request: NextRequest) {
    const auth = await authenticateDevApiRequest(request);
    if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    let body: { currentPassword?: string; newPassword?: string };
    try {
        body = (await request.json()) as { currentPassword?: string; newPassword?: string };
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const currentPassword = body.currentPassword ?? '';
    const newPassword = body.newPassword ?? '';

    const validationError = validateChangePasswordInput(currentPassword, newPassword);
    if (validationError) {
        return NextResponse.json({ error: validationError }, { status: 400 });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { email: auth.email },
            select: { id: true, passwordHash: true },
        });
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const currentOk = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!currentOk) {
            return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);
        const current = await resolveSessionFromRequest(request).catch(() => null);
        await prisma.$transaction([
            prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
            prisma.authSession.updateMany({ where: { userId: user.id, revokedAt: null, ...(current ? { id: { not: current.sessionId } } : {}) }, data: { revokedAt: new Date() } }),
            prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
        ]);

        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ error: 'Could not update password.' }, { status: 503 });
    }
}
import { NextRequest, NextResponse } from 'next/server';
import { resolveSessionFromRequest } from '@/lib/auth-session-db';
import { prisma } from '@/lib/prisma';
export async function POST(request: NextRequest) {
    try {
        const current = await resolveSessionFromRequest(request);
        if (!current) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
        await prisma.$transaction([
            prisma.authSession.updateMany({ where: { userId: current.user.id, id: { not: current.sessionId }, revokedAt: null }, data: { revokedAt: new Date() } }),
            prisma.refreshToken.updateMany({ where: { userId: current.user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
        ]);
        return NextResponse.json({ ok: true });
    } catch { return NextResponse.json({ error: 'Could not sign out other devices.' }, { status: 503 }); }
}

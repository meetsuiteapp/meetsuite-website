import { NextRequest, NextResponse } from 'next/server';
import { resolveDesktopToken } from '@/lib/desktop-auth';
import { prisma } from '@/lib/prisma';
export async function GET(request: NextRequest) {
    try {
        const row = await resolveDesktopToken(request.headers.get('authorization')?.replace(/^Bearer /i, '') ?? '');
        return row ? NextResponse.json({ email: row.user.email, expiresAt: row.expiresAt.getTime() }, { headers: { 'Cache-Control': 'no-store' } }) : NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
    } catch { return NextResponse.json({ error: 'Could not validate session.' }, { status: 503 }); }
}
export async function DELETE(request: NextRequest) {
    try {
        const row = await resolveDesktopToken(request.headers.get('authorization')?.replace(/^Bearer /i, '') ?? '');
        if (row) await prisma.authSession.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
        return NextResponse.json({ ok: true });
    } catch { return NextResponse.json({ error: 'Could not revoke session.' }, { status: 503 }); }
}

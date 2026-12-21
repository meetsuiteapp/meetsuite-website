import { NextRequest, NextResponse } from 'next/server';
import { resolveSessionFromRequest } from '@/lib/auth-session-db';
import { generateOpaqueToken, hashToken } from '@/lib/auth-tokens';
import { validChallenge } from '@/lib/desktop-auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
    try {
        const user = await resolveSessionFromRequest(request);
        if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
        const body = await request.json();
        if (!validChallenge(body.challenge) || !validChallenge(body.state)) return NextResponse.json({ error: 'Start sign-in from the desktop app.' }, { status: 400 });
        const code = generateOpaqueToken();
        await prisma.desktopHandoff.create({ data: { codeHash: hashToken(code), userId: user.user.id, challenge: body.challenge, expiresAt: new Date(Date.now() + 120_000) } });
        return NextResponse.json({ code, state: body.state }, { headers: { 'Cache-Control': 'no-store' } });
    } catch { return NextResponse.json({ error: 'Could not prepare desktop sign-in.' }, { status: 503 }); }
}

import { NextRequest, NextResponse } from 'next/server';
import { exchangeDesktopCode } from '@/lib/desktop-auth';
import { getClientIp } from '@/lib/client-ip';
import { sharedRateLimit } from '@/lib/rate-limit';
export async function POST(request: NextRequest) {
    if (!(await sharedRateLimit(`desktop-exchange:${getClientIp(request)}`, 20, 15 * 60_000)).ok) return NextResponse.json({ error: 'Too many attempts. Try again shortly.' }, { status: 429 });
    try {
        const { code, verifier } = await request.json();
        if (typeof code !== 'string' || typeof verifier !== 'string') return NextResponse.json({ error: 'Invalid sign-in request.' }, { status: 400 });
        const result = await exchangeDesktopCode(code, verifier);
        return result ? NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } }) : NextResponse.json({ error: 'Sign-in link expired or already used. Start again from the app.' }, { status: 401 });
    } catch { return NextResponse.json({ error: 'Could not complete sign-in.' }, { status: 503 }); }
}

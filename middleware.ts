import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIES = ['ms_session', 'ms_dev_web_session'];

/** Presence check only; account page verifies the DB-backed session. */
export function middleware(request: NextRequest) {
    if (request.nextUrl.pathname.startsWith('/api/')) {
        if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
            const origin = request.headers.get('origin');
            const allowed = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;
            if ((origin && origin !== allowed && origin !== request.nextUrl.origin) || request.headers.get('sec-fetch-site') === 'cross-site') {
                return NextResponse.json({ error: 'Cross-site request rejected.' }, { status: 403 });
            }
        }
        return NextResponse.next();
    }
    const hasSession = SESSION_COOKIES.some((name) => Boolean(request.cookies.get(name)?.value));
    if (!hasSession) {
        const login = new URL('/login', request.url);
        login.searchParams.set('next', request.nextUrl.pathname);
        return NextResponse.redirect(login);
    }
    return NextResponse.next();
}

export const config = {
    matcher: ['/account/:path*', '/api/:path*'],
};

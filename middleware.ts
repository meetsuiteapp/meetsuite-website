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
    if (request.nextUrl.pathname.split('/')[1] === 'account' && !hasSession) {
        const login = new URL('/login', request.url);
        login.searchParams.set('next', request.nextUrl.pathname);
        return NextResponse.redirect(login);
    }
    if (process.env.NODE_ENV !== 'production') return NextResponse.next();

    // Next reads the request policy to nonce its bootstrap and streamed scripts.
    const nonce = btoa(crypto.randomUUID());
    const policy = [
        "frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'", "form-action 'self'",
        "script-src 'nonce-" + nonce + "' 'strict-dynamic' 'self' https://va.vercel-scripts.com",
        "script-src-attr 'none'",
    ].join('; ');
    const headers = new Headers(request.headers);
    headers.set('Content-Security-Policy', policy);
    headers.set('x-nonce', nonce);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set('Content-Security-Policy', policy);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
}

export const config = {
    matcher: ['/api/:path*', '/((?!api/|_next/|_vercel/|.*\\..*).*)'],
};

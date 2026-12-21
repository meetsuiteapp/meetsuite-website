import { NextRequest, NextResponse } from 'next/server';
import { completeOAuth } from '@/lib/oauth-flow';
import { parseOAuthProvider, oauthConfigured } from '@/lib/oauth-providers';
import { prisma } from '@/lib/prisma';
import { createUserSession, attachSessionCookies } from '@/lib/auth-session-db';
import { getSiteUrl } from '@/lib/site-url';
import { generateEmailVerificationToken } from '@/lib/email-verification';
import { sendAccountEmail } from '@/lib/transactional-email';

export async function GET(request: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
    let destination = '/login?error=oauth';
    try {
        const provider = parseOAuthProvider((await params).provider);
        if (!provider || !oauthConfigured(provider)) throw new Error('Unavailable provider');
        const identity = await completeOAuth(provider, request.cookies.get('ms_oauth')?.value ?? '', request.nextUrl.searchParams.get('state') ?? '', request.nextUrl.searchParams.get('code') ?? '');
        let account = await prisma.oAuthAccount.findUnique({ where: { provider_providerAccountId: { provider, providerAccountId: identity.subject } }, include: { user: true } });
        if (!account) {
            // Never attach a provider to an existing account merely because email strings match.
            if (await prisma.user.findUnique({ where: { email: identity.email } })) { destination = '/login?error=existing-account'; throw new Error('Explicit account linking required'); }
            account = await prisma.oAuthAccount.create({ data: { provider, providerAccountId: identity.subject,
                user: { create: { email: identity.email, name: identity.name, passwordHash: '', emailVerifiedAt: identity.verified ? new Date() : null } } }, include: { user: true } });
        }
        if (account.user.status !== 'active') throw new Error('Inactive account');
        if (account.user.totpSecret) { destination = '/login?error=mfa-required'; throw new Error('Two-step verification requires password sign-in'); }
        if (!account.user.emailVerifiedAt) {
            const token = generateEmailVerificationToken();
            await prisma.emailVerificationToken.create({ data: { userId: account.userId, tokenHash: token.hash, expiresAt: token.expiresAt } });
            await sendAccountEmail(account.user.email, 'verify', token.raw);
            destination = '/login?notice=verify-email';
        } else {
            const tokens = await createUserSession(account.userId, { remember: true });
            const response = NextResponse.redirect(new URL(identity.next, getSiteUrl()));
            attachSessionCookies(response, tokens, true);
            response.cookies.set('ms_oauth', '', { path: '/api/auth/oauth', maxAge: 0 });
            return response;
        }
    } catch { /* Return a public error, never provider credentials or claims. */ }
    const response = NextResponse.redirect(new URL(destination, getSiteUrl()));
    response.cookies.set('ms_oauth', '', { path: '/api/auth/oauth', maxAge: 0 });
    return response;
}

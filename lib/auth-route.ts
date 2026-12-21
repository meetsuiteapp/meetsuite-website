import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { assertAuthConfigured, getAuthConfig } from '@/lib/auth-config';
import { writeAuthAuditLog } from '@/lib/auth-audit';
import {
    buildDevVerifyEmailUrl,
    generateEmailVerificationToken,
    hashEmailVerificationToken,
} from '@/lib/email-verification';
import {
    clientIpHash,
    createUserSession,
    resolveSessionFromRequest,
} from '@/lib/auth-session-db';
import { setSessionCookieOnResponse } from '@/lib/web-session';
import { prisma } from '@/lib/prisma';
import { emailDeliveryConfigured, sendAccountEmail } from './transactional-email';
import { verifyUserMfa } from './mfa-auth';
import { sharedRateLimit } from './rate-limit';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export function authConfigErrorResponse() {
    const configured = assertAuthConfigured();
    if (configured.ok) return null;
    return NextResponse.json({ error: configured.reason }, { status: 503 });
}

export function invalidEmailResponse() {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
}

export function validateEmail(email: string): boolean {
    return EMAIL_RE.test(email);
}

function devAutoVerifyEmail(): boolean {
    return process.env.NODE_ENV !== 'production';
}

export async function signInWithPassword(
    request: NextRequest,
    email: string,
    password: string,
    remember: boolean,
    code?: string,
): Promise<NextResponse> {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;

    const ipHash = clientIpHash(request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown');
    const userAgent = request.headers.get('user-agent');

    let user: {
        id: string;
        email: string;
        passwordHash: string;
        name: string | null;
        status: string;
        emailVerifiedAt: Date | null;
        totpSecret: string | null;
    } | null = null;

    try {
        user = await prisma.user.findUnique({
            where: { email },
            select: {
                id: true,
                email: true,
                passwordHash: true,
                name: true,
                status: true,
                emailVerifiedAt: true,
                totpSecret: true,
            },
        });
    } catch {
        return NextResponse.json(
            { error: 'Database unavailable. Is Postgres running (`npm run db:up`)?' },
            { status: 503 },
        );
    }

    const bcryptCost = getAuthConfig().bcryptCost;

    if (!user || user.status !== 'active') {
        await writeAuthAuditLog('login_failed', { ipHash });
        return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
    }

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) {
        await writeAuthAuditLog('login_failed', { userId: user.id, ipHash });
        return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
    }

    if (!user.emailVerifiedAt && process.env.NODE_ENV === 'production') {
        return NextResponse.json(
            { error: 'Verify your email before signing in. Check your inbox for the link.', needsVerification: true },
            { status: 403 },
        );
    }

    // Two-step verification: a correct password alone never creates a session.
    if (user.totpSecret) {
        const attempts = await sharedRateLimit(`mfa-login:${user.id}`, 10, 15 * 60_000);
        if (!attempts.ok) {
            return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
        }
        if (!code) {
            return NextResponse.json(
                { error: 'Enter the 6-digit code from your authenticator app.', mfaRequired: true },
                { status: 401 },
            );
        }
        let codeOk = false;
        try {
            codeOk = await verifyUserMfa(user.id, code);
        } catch {
            return NextResponse.json({ error: 'Could not verify the code.' }, { status: 503 });
        }
        if (!codeOk) {
            await writeAuthAuditLog('mfa_failed', { userId: user.id, ipHash });
            return NextResponse.json(
                { error: 'Incorrect authentication code.', mfaRequired: true },
                { status: 401 },
            );
        }
    }

    let tokens;
    try {
        tokens = await createUserSession(user.id, {
            remember,
            userAgent,
            ipHash,
            rotateExisting: true,
        });
    } catch {
        return NextResponse.json({ error: 'Could not create session.' }, { status: 503 });
    }

    await writeAuthAuditLog('login_success', { userId: user.id, ipHash });

    const response = NextResponse.json({
        success: true,
        email: user.email,
        name: user.name ?? user.email.split('@')[0],
    });
    setSessionCookieOnResponse(response, tokens, remember);
    return response;
}

export async function signUpWithPassword(
    request: NextRequest,
    name: string,
    email: string,
    password: string,
): Promise<NextResponse> {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;

    const ipHash = clientIpHash(request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown');
    const userAgent = request.headers.get('user-agent');
    const passwordHash = await bcrypt.hash(password, getAuthConfig().bcryptCost);
    const autoVerify = devAutoVerifyEmail();
    if (!autoVerify && !emailDeliveryConfigured()) return NextResponse.json({ error: 'Account email delivery is temporarily unavailable.' }, { status: 503 });

    let devVerificationLink: string | undefined;

    try {
        const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
        if (existing) {
            return NextResponse.json(
                { error: 'An account with this email already exists. Try signing in.' },
                { status: 409 },
            );
        }

        const user = await prisma.user.create({
            data: {
                email,
                name,
                passwordHash,
                emailVerifiedAt: autoVerify ? new Date() : null,
            },
            select: { id: true, email: true, name: true, emailVerifiedAt: true },
        });

        if (!autoVerify) {
            const { raw, hash, expiresAt } = generateEmailVerificationToken();
            await prisma.emailVerificationToken.create({
                data: { userId: user.id, tokenHash: hash, expiresAt },
            });
            await sendAccountEmail(email, 'verify', raw);
            if (process.env.NODE_ENV !== 'production') {
                const origin =
                    process.env.MEETSUITE_WEB_ORIGIN?.trim() ||
                    request.nextUrl.origin ||
                    'http://localhost:3000';
                devVerificationLink = buildDevVerifyEmailUrl(origin, raw);
                console.info(`[signup] verify link for ${email}: ${devVerificationLink}`);
            }
        }

        await writeAuthAuditLog('signup', { userId: user.id, ipHash });

        const payload: {
            success: true;
            email: string;
            name: string | null;
            devVerificationLink?: string;
            requiresVerification?: boolean;
        } = {
            success: true,
            email: user.email,
            name: user.name,
        };

        if (devVerificationLink) {
            payload.devVerificationLink = devVerificationLink;
        }

        if (!autoVerify) {
            payload.requiresVerification = true;
            return NextResponse.json(payload, { status: 201 });
        }

        const tokens = await createUserSession(user.id, {
            remember: true,
            userAgent,
            ipHash,
        });

        const response = NextResponse.json(payload);
        setSessionCookieOnResponse(response, tokens, true);
        return response;
    } catch {
        return NextResponse.json(
            { error: 'Database unavailable. Is Postgres running (`npm run db:up`)?' },
            { status: 503 },
        );
    }
}

export async function verifyEmailWithToken(rawToken: string): Promise<NextResponse> {
    const cfgErr = authConfigErrorResponse();
    if (cfgErr) return cfgErr;

    const tokenHash = hashEmailVerificationToken(rawToken);

    try {
        const record = await prisma.emailVerificationToken.findUnique({
            where: { tokenHash },
            select: {
                id: true,
                expiresAt: true,
                usedAt: true,
                userId: true,
            },
        });

        if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
            return NextResponse.json({ error: 'Invalid or expired verification token.' }, { status: 400 });
        }

        await prisma.$transaction([
            prisma.user.update({
                where: { id: record.userId },
                data: { emailVerifiedAt: new Date() },
            }),
            prisma.emailVerificationToken.update({
                where: { id: record.id },
                data: { usedAt: new Date() },
            }),
        ]);

        await writeAuthAuditLog('email_verified', { userId: record.userId });

        return NextResponse.json({ success: true, verified: true });
    } catch {
        return NextResponse.json({ error: 'Could not verify email.' }, { status: 503 });
    }
}

export async function requireAuthenticatedUser(request: NextRequest): Promise<
    | { ok: true; user: NonNullable<Awaited<ReturnType<typeof resolveSessionFromRequest>>>['user'] }
    | { ok: false; response: NextResponse }
> {
    const resolved = await resolveSessionFromRequest(request);
    if (!resolved) {
        return { ok: false, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
    }
    return { ok: true, user: resolved.user };
}

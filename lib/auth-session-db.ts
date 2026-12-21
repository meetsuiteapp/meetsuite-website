import type { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getAuthConfig } from '@/lib/auth-config';
import { writeAuthAuditLog } from '@/lib/auth-audit';
import { generateOpaqueToken, hashIp, hashToken } from '@/lib/auth-tokens';
import { prisma } from '@/lib/prisma';

export type ResolvedWebUser = {
    id: string;
    email: string;
    name: string | null;
    plan: string;
    timezone: string;
    monthlyCallCount: number;
    usagePeriodStart: Date;
    status: string;
    emailVerifiedAt: Date | null;
};

const USER_SELECT = {
    id: true,
    email: true,
    name: true,
    plan: true,
    timezone: true,
    monthlyCallCount: true,
    usagePeriodStart: true,
    status: true,
    emailVerifiedAt: true,
} as const;

function sessionTtlMs(remember: boolean): number {
    const cfg = getAuthConfig();
    return remember ? cfg.sessionTtlMs : cfg.accessTtlMs;
}

function refreshTtlMs(): number {
    return getAuthConfig().refreshTtlMs;
}

export async function revokeAuthSessionsForUser(userId: string): Promise<void> {
    await prisma.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
    });
}

export async function revokeRefreshFamily(familyId: string): Promise<void> {
    await prisma.refreshToken.updateMany({
        where: { familyId, revokedAt: null },
        data: { revokedAt: new Date() },
    });
}

export async function createUserSession(
    userId: string,
    options: {
        remember: boolean;
        userAgent?: string | null;
        ipHash?: string | null;
        rotateExisting?: boolean;
    },
): Promise<{ sessionToken: string; refreshToken: string; familyId: string }> {
    if (options.rotateExisting) {
        await revokeAuthSessionsForUser(userId);
    }

    const sessionToken = generateOpaqueToken();
    const refreshToken = generateOpaqueToken();
    const familyId = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + sessionTtlMs(options.remember));
    const refreshExpiresAt = new Date(Date.now() + refreshTtlMs());

    await prisma.$transaction([
        prisma.authSession.create({
            data: {
                userId,
                tokenHash: hashToken(sessionToken),
                expiresAt,
                userAgent: options.userAgent?.slice(0, 512) ?? null,
                ipHash: options.ipHash ?? null,
            },
        }),
        prisma.refreshToken.create({
            data: {
                userId,
                familyId,
                tokenHash: hashToken(refreshToken),
                expiresAt: refreshExpiresAt,
            },
        }),
    ]);

    return { sessionToken, refreshToken, familyId };
}

export function attachSessionCookies(
    response: NextResponse,
    tokens: { sessionToken: string; refreshToken: string },
    remember: boolean,
): void {
    const cfg = getAuthConfig();
    const sessionMaxAge = Math.floor(sessionTtlMs(remember) / 1000);
    const refreshMaxAge = Math.floor(refreshTtlMs() / 1000);
    const secure = process.env.NODE_ENV === 'production';

    response.cookies.set({
        name: cfg.sessionCookieName,
        value: tokens.sessionToken,
        httpOnly: true,
        secure,
        sameSite: 'lax',
        path: '/',
        maxAge: sessionMaxAge,
    });

    response.cookies.set({
        name: cfg.refreshCookieName,
        value: tokens.refreshToken,
        httpOnly: true,
        secure,
        sameSite: 'strict',
        path: cfg.refreshCookiePath,
        maxAge: refreshMaxAge,
    });

    // Clear legacy dev cookie if present.
    response.cookies.set({
        name: cfg.legacySessionCookieName,
        value: '',
        httpOnly: true,
        secure,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
    });
}

export function clearSessionCookiesOnResponse(response: NextResponse): void {
    const cfg = getAuthConfig();
    const secure = process.env.NODE_ENV === 'production';

    for (const name of [cfg.sessionCookieName, cfg.legacySessionCookieName]) {
        response.cookies.set({
            name,
            value: '',
            httpOnly: true,
            secure,
            sameSite: 'lax',
            path: '/',
            maxAge: 0,
        });
    }

    response.cookies.set({
        name: cfg.refreshCookieName,
        value: '',
        httpOnly: true,
        secure,
        sameSite: 'strict',
        path: cfg.refreshCookiePath,
        maxAge: 0,
    });
}

export async function resolveSessionFromRequest(
    request: NextRequest,
): Promise<{ user: ResolvedWebUser; sessionId: string } | null> {
    const cfg = getAuthConfig();
    const raw =
        request.cookies.get(cfg.sessionCookieName)?.value ??
        request.cookies.get(cfg.legacySessionCookieName)?.value;
    if (!raw) return null;

    const tokenHash = hashToken(raw);
    const row = await prisma.authSession.findUnique({
        where: { tokenHash },
        select: {
            id: true,
            expiresAt: true,
            revokedAt: true,
            user: { select: USER_SELECT },
        },
    });

    if (!row || row.revokedAt || row.expiresAt.getTime() < Date.now()) return null;
    if (row.user.status !== 'active') return null;

    return { user: row.user, sessionId: row.id };
}

export async function resolveSessionFromCookies(): Promise<ResolvedWebUser | null> {
    const cfg = getAuthConfig();
    const jar = await cookies();
    const raw =
        jar.get(cfg.sessionCookieName)?.value ?? jar.get(cfg.legacySessionCookieName)?.value;
    if (!raw) return null;

    const tokenHash = hashToken(raw);
    try {
        const row = await prisma.authSession.findUnique({
            where: { tokenHash },
            select: {
                expiresAt: true,
                revokedAt: true,
                user: { select: USER_SELECT },
            },
        });
        if (!row || row.revokedAt || row.expiresAt.getTime() < Date.now()) return null;
        if (row.user.status !== 'active') return null;
        return row.user;
    } catch {
        return null;
    }
}

export async function revokeSessionFromRequest(request: NextRequest): Promise<string | null> {
    const cfg = getAuthConfig();
    const raw =
        request.cookies.get(cfg.sessionCookieName)?.value ??
        request.cookies.get(cfg.legacySessionCookieName)?.value;
    if (!raw) return null;

    const tokenHash = hashToken(raw);
    const row = await prisma.authSession.findUnique({
        where: { tokenHash },
        select: { id: true, userId: true },
    });
    if (!row) return null;

    await prisma.authSession.update({
        where: { id: row.id },
        data: { revokedAt: new Date() },
    });

    return row.userId;
}

export async function rotateRefreshToken(
    refreshRaw: string,
    meta: { userAgent?: string | null; ipHash?: string | null },
): Promise<
    | {
          ok: true;
          sessionToken: string;
          refreshToken: string;
          userId: string;
          remember: boolean;
      }
    | { ok: false; reason: 'invalid' | 'reuse' }
> {
    const tokenHash = hashToken(refreshRaw);
    const existing = await prisma.refreshToken.findUnique({
        where: { tokenHash },
        select: {
            id: true,
            userId: true,
            familyId: true,
            expiresAt: true,
            revokedAt: true,
        },
    });

    if (!existing) return { ok: false, reason: 'invalid' };

    if (existing.revokedAt) {
        await revokeRefreshFamily(existing.familyId);
        await writeAuthAuditLog('refresh_reuse_detected', {
            userId: existing.userId,
            ipHash: meta.ipHash ?? null,
        });
        return { ok: false, reason: 'reuse' };
    }

    if (existing.expiresAt.getTime() < Date.now()) {
        return { ok: false, reason: 'invalid' };
    }

    const sessionToken = generateOpaqueToken();
    const refreshToken = generateOpaqueToken();
    const sessionExpires = new Date(Date.now() + getAuthConfig().sessionTtlMs);
    const refreshExpires = new Date(Date.now() + refreshTtlMs());

    // Claim the old token conditionally so two concurrent refreshes cannot both mint a new pair.
    // The loser fails without revoking the family: its sibling request holds the valid new token.
    const claimed = await prisma.$transaction(async tx => {
        const claim = await tx.refreshToken.updateMany({
            where: { id: existing.id, revokedAt: null },
            data: { revokedAt: new Date() },
        });
        if (claim.count !== 1) return false;
        await tx.refreshToken.create({
            data: {
                userId: existing.userId,
                familyId: existing.familyId,
                tokenHash: hashToken(refreshToken),
                expiresAt: refreshExpires,
            },
        });
        await tx.authSession.create({
            data: {
                userId: existing.userId,
                tokenHash: hashToken(sessionToken),
                expiresAt: sessionExpires,
                userAgent: meta.userAgent?.slice(0, 512) ?? null,
                ipHash: meta.ipHash ?? null,
            },
        });
        return true;
    });
    if (!claimed) return { ok: false, reason: 'invalid' };

    await writeAuthAuditLog('refresh_rotated', {
        userId: existing.userId,
        ipHash: meta.ipHash ?? null,
    });

    return {
        ok: true,
        sessionToken,
        refreshToken,
        userId: existing.userId,
        remember: true,
    };
}

export function clientIpHash(ip: string): string {
    return hashIp(ip, getAuthConfig().secret);
}
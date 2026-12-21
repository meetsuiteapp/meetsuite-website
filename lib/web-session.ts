import type { NextRequest, NextResponse } from 'next/server';
import {
    attachSessionCookies,
    clearSessionCookiesOnResponse,
    resolveSessionFromCookies,
    resolveSessionFromRequest,
    type ResolvedWebUser,
} from '@/lib/auth-session-db';

export type WebUserRow = ResolvedWebUser;

export async function getWebSessionEmail(): Promise<string | null> {
    const user = await getWebSessionUser();
    return user?.email ?? null;
}

export async function getWebSessionUser(): Promise<WebUserRow | null> {
    return resolveSessionFromCookies();
}

export async function getWebSessionUserFromRequest(
    request: NextRequest,
): Promise<WebUserRow | null> {
    const resolved = await resolveSessionFromRequest(request);
    return resolved?.user ?? null;
}

export function setSessionCookieOnResponse(
    response: NextResponse,
    tokens: { sessionToken: string; refreshToken: string },
    remember: boolean,
): void {
    attachSessionCookies(response, tokens, remember);
}

export function clearSessionCookieOnResponse(response: NextResponse): void {
    clearSessionCookiesOnResponse(response);
}
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { DevDesktopSessionTokenPayload } from '@business-suite/contracts';

function signPayload(encoded: string, secret: string): string {
    return createHmac('sha256', secret).update(encoded).digest('base64url');
}

function encodeSegment(value: unknown): string {
    return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

export function issueDevDesktopToken(
    email: string,
    secret: string,
    ttlMs: number,
): { token: string; payload: DevDesktopSessionTokenPayload } {
    const issuedAt = Date.now();
    const expiresAt = issuedAt + ttlMs;
    const payload: DevDesktopSessionTokenPayload = {
        email,
        issuedAt,
        expiresAt,
        kind: 'dev-opaque',
    };
    const body = encodeSegment(payload);
    const sig = signPayload(body, secret);
    return { token: `${body}.${sig}`, payload };
}

export function issueWebSessionValue(email: string, secret: string, ttlMs: number): string {
    const payload = { email, exp: Date.now() + ttlMs, v: 1 as const };
    const body = encodeSegment(payload);
    const sig = signPayload(body, secret);
    return `${body}.${sig}`;
}

export function verifyDevDesktopToken(
    token: string,
    secret: string,
): DevDesktopSessionTokenPayload | null {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expected = signPayload(body, secret);
    try {
        const a = Buffer.from(sig, 'base64url');
        const b = Buffer.from(expected, 'base64url');
        if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    } catch {
        return null;
    }
    try {
        const payload = JSON.parse(
            Buffer.from(body, 'base64url').toString('utf8'),
        ) as DevDesktopSessionTokenPayload;
        if (payload.kind !== 'dev-opaque' || !payload.email) return null;
        if (Date.now() > payload.expiresAt) return null;
        return payload;
    } catch {
        return null;
    }
}

export function readWebSessionValue(
    raw: string | undefined,
    secret: string,
): { email: string } | null {
    if (!raw) return null;
    const parts = raw.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expected = signPayload(body, secret);
    try {
        const a = Buffer.from(sig, 'base64url');
        const b = Buffer.from(expected, 'base64url');
        if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    } catch {
        return null;
    }
    try {
        const payload = JSON.parse(
            Buffer.from(body, 'base64url').toString('utf8'),
        ) as { email?: string; exp?: number; v?: number };
        if (!payload.email || !payload.exp || payload.v !== 1) return null;
        if (Date.now() > payload.exp) return null;
        return { email: payload.email };
    } catch {
        return null;
    }
}
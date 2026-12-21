import { createHash, randomBytes } from 'node:crypto';

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

export function generateEmailVerificationToken(): { raw: string; hash: string; expiresAt: Date } {
    const raw = randomBytes(32).toString('base64url');
    const hash = hashEmailVerificationToken(raw);
    return { raw, hash, expiresAt: new Date(Date.now() + VERIFY_TTL_MS) };
}

export function hashEmailVerificationToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
}

export function buildDevVerifyEmailUrl(origin: string, rawToken: string): string {
    const base = origin.replace(/\/$/, '');
    return `${base}/api/auth/verify-email?token=${encodeURIComponent(rawToken)}`;
}
import { createHash, randomBytes } from 'node:crypto';

const RESET_TTL_MS = 60 * 60 * 1000;

export function generatePasswordResetToken(): { raw: string; hash: string; expiresAt: Date } {
    const raw = randomBytes(32).toString('base64url');
    const hash = hashResetToken(raw);
    return { raw, hash, expiresAt: new Date(Date.now() + RESET_TTL_MS) };
}

export function hashResetToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
}

export function buildDevResetUrl(origin: string, rawToken: string): string {
    const base = origin.replace(/\/$/, '');
    return `${base}/reset-password?token=${encodeURIComponent(rawToken)}`;
}

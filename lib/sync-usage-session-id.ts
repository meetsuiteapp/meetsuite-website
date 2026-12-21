import { createHash } from 'node:crypto';

const MAX_DESKTOP_SESSION_ID_LEN = 80;
const DESKTOP_SESSION_ID_PATTERN = /^[a-zA-Z0-9:_-]{1,80}$/;

export function normalizeDesktopSessionId(raw: unknown, startedAt: Date, title: string): string | null {
    if (typeof raw === 'string') {
        const trimmed = raw.trim().slice(0, MAX_DESKTOP_SESSION_ID_LEN);
        if (DESKTOP_SESSION_ID_PATTERN.test(trimmed)) return trimmed;
    }
    const titlePart = title.trim().slice(0, 120);
    if (!titlePart) return null;
    const digest = createHash('sha256')
        .update(`${startedAt.toISOString()}\0${titlePart}`)
        .digest('hex')
        .slice(0, 40);
    return `stable:${digest}`;
}
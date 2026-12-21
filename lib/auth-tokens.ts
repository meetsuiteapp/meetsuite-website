import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export function generateOpaqueToken(): string {
    return randomBytes(32).toString('base64url');
}

export function hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
}

export function hashIp(ip: string, pepper: string): string {
    return createHash('sha256').update(`${pepper}:${ip}`, 'utf8').digest('hex').slice(0, 40);
}

export function tokensEqual(a: string, b: string): boolean {
    try {
        const ba = Buffer.from(a, 'utf8');
        const bb = Buffer.from(b, 'utf8');
        if (ba.length !== bb.length) return false;
        return timingSafeEqual(ba, bb);
    } catch {
        return false;
    }
}
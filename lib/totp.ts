import { createHmac, createHash, randomBytes, createCipheriv, createDecipheriv, timingSafeEqual } from 'node:crypto';
import { getAuthConfig } from './auth-config';
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(bytes: Buffer): string {
    let bits = 0, value = 0, result = '';
    for (const byte of bytes) { value = (value << 8) | byte; bits += 8; while (bits >= 5) { result += alphabet[(value >>> (bits - 5)) & 31]; bits -= 5; } }
    if (bits) result += alphabet[(value << (5 - bits)) & 31];
    return result;
}
export function totpCode(secret: Buffer, step: number): string {
    const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(step));
    const hmac = createHmac('sha1', secret).update(counter).digest(), offset = hmac[19] & 15;
    return String((hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
export function validTotpStep(secret: Buffer, code: string, now = Date.now()): number | null {
    if (!/^\d{6}$/.test(code)) return null;
    const step = Math.floor(now / 30_000);
    for (const candidate of [step, step - 1, step + 1]) if (candidate >= 0 && timingSafeEqual(Buffer.from(totpCode(secret, candidate)), Buffer.from(code))) return candidate;
    return null;
}
const encryptionKey = () => createHash('sha256').update('meetsuite-totp:' + getAuthConfig().secret).digest();
export function encryptTotp(secret: Buffer): string {
    const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
    return Buffer.concat([iv, cipher.update(secret), cipher.final(), cipher.getAuthTag()]).toString('base64url');
}
export function decryptTotp(value: string): Buffer {
    const data = Buffer.from(value, 'base64url'), decipher = createDecipheriv('aes-256-gcm', encryptionKey(), data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(-16)); return Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]);
}

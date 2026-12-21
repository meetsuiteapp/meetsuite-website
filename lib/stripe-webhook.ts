import { createHmac, timingSafeEqual } from 'node:crypto';
export function verifyStripeSignature(body: string, header: string, secret: string, now = Date.now()): boolean {
    const parts = header.split(',').map(item => item.trim().split('='));
    const timestamp = parts.find(([key]) => key === 't')?.[1];
    if (!timestamp || !/^\d+$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
    const expected = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest();
    return parts.some(([key, value]) => key === 'v1' && /^[a-f0-9]{64}$/i.test(value) && timingSafeEqual(Buffer.from(value, 'hex'), expected));
}

import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';

describe('website security headers', () => {
    it('applies clickjacking, sniffing and referrer protection to every route', async () => {
        const rules = await nextConfig.headers!();
        expect(rules).toHaveLength(1);
        expect(rules[0].source).toBe('/:path*');
        const headers = Object.fromEntries(rules[0].headers.map(h => [h.key, h.value]));
        expect(headers['X-Content-Type-Options']).toBe('nosniff');
        expect(headers['X-Frame-Options']).toBe('DENY');
        expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
        expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'none'");
        expect(headers['Permissions-Policy']).toContain('camera=()');
    });
    it('does not advertise the framework', () => expect(nextConfig.poweredByHeader).toBe(false));
});

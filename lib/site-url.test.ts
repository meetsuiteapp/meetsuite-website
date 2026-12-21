import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSiteUrl } from './site-url';

const clear = () => { for (const k of ['NEXT_PUBLIC_SITE_URL', 'MEETSUITE_PROD_WEB_ORIGIN', 'VERCEL_PROJECT_PRODUCTION_URL', 'VERCEL_URL']) vi.stubEnv(k, ''); };

describe('getSiteUrl', () => {
    afterEach(() => vi.unstubAllEnvs());
    it('prefers the configured domain and trims trailing slashes', () => {
        clear(); vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://my-domain.io/'); vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'x.vercel.app');
        expect(getSiteUrl()).toBe('https://my-domain.io');
    });
    it('falls back to MEETSUITE_PROD_WEB_ORIGIN, then to the Vercel production host, then the deployment host', () => {
        clear(); vi.stubEnv('MEETSUITE_PROD_WEB_ORIGIN', 'https://prod.example.org');
        expect(getSiteUrl()).toBe('https://prod.example.org');
        clear(); vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'meetsuite-website.vercel.app'); vi.stubEnv('VERCEL_URL', 'meetsuite-website-abc.vercel.app');
        expect(getSiteUrl()).toBe('https://meetsuite-website.vercel.app');
        clear(); vi.stubEnv('VERCEL_URL', 'meetsuite-website-abc.vercel.app');
        expect(getSiteUrl()).toBe('https://meetsuite-website-abc.vercel.app');
    });
    it('never invents a production domain: with nothing configured it is localhost', () => {
        clear();
        expect(getSiteUrl()).toBe('http://localhost:3000');
        expect(getSiteUrl()).not.toMatch(/meetsuite\.app/);
    });
});

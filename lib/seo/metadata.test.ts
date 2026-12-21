import { describe, expect, it, vi, afterEach } from 'vitest';
import { getCanonicalUrl, SITE_NAME } from './constants';
import { getSiteUrl } from '../site-url';

afterEach(() => vi.unstubAllEnvs());

describe('seo constants', () => {
    it('builds canonical URLs from site origin', () => {
        vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.test');
        expect(getSiteUrl()).toBe('https://example.test');
        expect(getCanonicalUrl('/about')).toBe('https://example.test/about');
        expect(SITE_NAME).toBe('MeetSuite');
    });
});
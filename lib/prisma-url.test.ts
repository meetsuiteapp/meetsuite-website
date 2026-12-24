import { describe, it, expect } from 'vitest';
import { tuneDatabaseUrl } from './prisma';

const POOLED = 'postgresql://u:p@ep-x-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require';
const DIRECT = 'postgresql://u:p@ep-x.us-east-1.aws.neon.tech/neondb?sslmode=require';

describe('tuneDatabaseUrl', () => {
    it('adds pgbouncer for a pooled URL in production and preserves existing params', () => {
        const out = new URL(tuneDatabaseUrl(POOLED, true)!);
        expect(out.searchParams.get('pgbouncer')).toBe('true');
        expect(out.searchParams.get('sslmode')).toBe('require');
    });

    it('does not pin connection_limit', () => {
        const out = new URL(tuneDatabaseUrl(POOLED, true)!);
        expect(out.searchParams.has('connection_limit')).toBe(false);
    });

    it('leaves a direct (non-pooled) URL untouched', () => {
        expect(tuneDatabaseUrl(DIRECT, true)).toBe(DIRECT);
    });

    it('does nothing outside production', () => {
        expect(tuneDatabaseUrl(POOLED, false)).toBe(POOLED);
    });

    it('never overrides an explicitly configured pgbouncer flag', () => {
        const explicit = DIRECT + '&pgbouncer=true';
        const out = new URL(tuneDatabaseUrl(explicit, true)!);
        expect(out.searchParams.get('pgbouncer')).toBe('true');
    });

    it('passes through undefined / invalid input safely', () => {
        expect(tuneDatabaseUrl(undefined, true)).toBeUndefined();
        expect(tuneDatabaseUrl('not-a-url', true)).toBe('not-a-url');
    });
});

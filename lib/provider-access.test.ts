import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ findFirst: vi.fn() }));
vi.mock('./prisma', () => ({ prisma: { callSession: { findFirst: mocks.findFirst } } }));
vi.mock('./rate-limit', () => ({ sharedRateLimit: async () => ({ ok: true }) }));
import { providerAccess } from './provider-access';

const ID = '11111111-2222-3333-4444-555555555555';
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);

describe('providerAccess meeting authorization (production)', () => {
    beforeEach(() => { mocks.findFirst.mockReset(); vi.stubEnv('NODE_ENV', 'production'); });
    afterEach(() => vi.unstubAllEnvs());

    it('does not query meetings outside production', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        expect(await providerAccess('a@example.com', 'answer')).toBeNull();
        expect(mocks.findFirst).not.toHaveBeenCalled();
    });

    it('requires a well-formed meeting id and never queries without one', async () => {
        expect((await providerAccess('a@example.com', 'speech'))?.status).toBe(402);
        expect((await providerAccess('a@example.com', 'speech', 'not-an-id'))?.status).toBe(402);
        expect(mocks.findFirst).not.toHaveBeenCalled();
    });

    it('looks the meeting up by id AND owner, so another account cannot borrow it', async () => {
        mocks.findFirst.mockResolvedValue(null);
        expect((await providerAccess('a@example.com', 'answer', ID))?.status).toBe(402);
        expect(mocks.findFirst.mock.calls[0][0].where).toEqual({ desktopSessionId: ID, user: { email: 'a@example.com' } });
    });

    it('lets a fresh reservation obtain the speech credential, but not answers or translation', async () => {
        mocks.findFirst.mockResolvedValue({ status: 'reserved', startedAt: minutesAgo(1), activatedAt: null });
        expect(await providerAccess('a@example.com', 'speech', ID)).toBeNull();
        expect((await providerAccess('a@example.com', 'answer', ID))?.status).toBe(402);
        expect((await providerAccess('a@example.com', 'translation', ID))?.status).toBe(402);
    });

    it('rejects an expired reservation', async () => {
        mocks.findFirst.mockResolvedValue({ status: 'reserved', startedAt: minutesAgo(30), activatedAt: null });
        expect((await providerAccess('a@example.com', 'speech', ID))?.status).toBe(402);
    });

    it('allows live features only while the meeting is active and within its window', async () => {
        mocks.findFirst.mockResolvedValue({ status: 'active', startedAt: minutesAgo(10), activatedAt: minutesAgo(9) });
        for (const f of ['speech', 'answer', 'translation'] as const) expect(await providerAccess('a@example.com', f, ID)).toBeNull();
        mocks.findFirst.mockResolvedValue({ status: 'active', startedAt: minutesAgo(13 * 60), activatedAt: minutesAgo(13 * 60) });
        expect((await providerAccess('a@example.com', 'answer', ID))?.status).toBe(402);
    });

    it('blocks live transcription and answers for completed, cancelled and expired meetings', async () => {
        for (const status of ['completed', 'cancelled', 'expired']) {
            mocks.findFirst.mockResolvedValue({ status, startedAt: minutesAgo(5), activatedAt: minutesAgo(4) });
            expect((await providerAccess('a@example.com', 'speech', ID))?.status).toBe(402);
            expect((await providerAccess('a@example.com', 'answer', ID))?.status).toBe(402);
        }
    });

    it('lets post-call analysis run after Stop, but not for a meeting that never became active', async () => {
        mocks.findFirst.mockResolvedValue({ status: 'completed', startedAt: minutesAgo(60), activatedAt: minutesAgo(59) });
        expect(await providerAccess('a@example.com', 'analysis', ID)).toBeNull();
        mocks.findFirst.mockResolvedValue({ status: 'cancelled', startedAt: minutesAgo(60), activatedAt: null });
        expect((await providerAccess('a@example.com', 'analysis', ID))?.status).toBe(402);
    });

    it('fails closed when the meeting lookup errors', async () => {
        mocks.findFirst.mockRejectedValue(new Error('db down'));
        expect((await providerAccess('a@example.com', 'answer', ID))?.status).toBe(503);
    });
});

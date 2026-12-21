import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/account/sync-usage/route';

const prismaMock = vi.hoisted(() => ({
    user: { findUnique: vi.fn() },
    transaction: vi.fn(),
    callSession: { createMany: vi.fn() },
    userUpdate: vi.fn(),
}));

vi.mock('@/lib/dev-api-auth', () => ({
    authenticateDevApiRequest: vi.fn().mockResolvedValue({ ok: true, email: 'u@test.com', via: 'bearer' }),
}));

vi.mock('@/lib/prisma', () => ({
    prisma: {
        user: { findUnique: prismaMock.user.findUnique },
        $transaction: prismaMock.transaction,
    },
}));

beforeEach(() => {
    prismaMock.user.findUnique.mockReset();
    prismaMock.transaction.mockReset();
    prismaMock.callSession.createMany.mockReset();
    prismaMock.userUpdate.mockReset();

    prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        plan: 'free',
        monthlyCallCount: 1,
        usagePeriodStart: new Date(),
    });

    prismaMock.transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = {
            callSession: {
                updateMany: vi.fn().mockResolvedValue({ count: 0 }),
                findFirst: vi.fn().mockResolvedValue(null),
                createMany: prismaMock.callSession.createMany,
            },
            user: {
                update: prismaMock.userUpdate,
                findUniqueOrThrow: prismaMock.userUpdate,
            },
        };
        return fn(tx);
    });

    prismaMock.callSession.createMany.mockResolvedValue({ count: 1 });
    prismaMock.userUpdate.mockResolvedValue({
        monthlyCallCount: 2,
        usagePeriodStart: new Date(),
    });
});

function postBody(sessions: unknown[]) {
    return new NextRequest('http://localhost/api/account/sync-usage', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessions }),
    });
}

describe('POST /api/account/sync-usage', () => {
    it('increments monthlyCallCount only for newly inserted sessions', async () => {
        prismaMock.callSession.createMany
            .mockResolvedValueOnce({ count: 1 })
            .mockResolvedValueOnce({ count: 0 });

        const res = await POST(
            postBody([
                {
                    desktopSessionId: 'sess-a',
                    title: 'Call A',
                    startedAt: '2025-01-01T00:00:00.000Z',
                },
                {
                    desktopSessionId: 'sess-a',
                    title: 'Call A duplicate',
                    startedAt: '2025-01-01T00:00:00.000Z',
                },
            ]),
        );
        const json = (await res.json()) as { accepted: number; skipped: number; monthlyCallCount: number };
        expect(res.status).toBe(200);
        expect(json.accepted).toBe(1);
        expect(json.skipped).toBe(1);
        expect(prismaMock.userUpdate).toHaveBeenCalledWith(
            expect.objectContaining({ data: { monthlyCallCount: { increment: 1 } } }),
        );
    });
});

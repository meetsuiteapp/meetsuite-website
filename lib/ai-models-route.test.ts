import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '../app/api/ai/models/route';

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
}));

vi.mock('@/lib/dev-api-auth', () => ({
    authenticateDevApiRequest: mocks.auth,
}));

describe('GET /api/ai/models', () => {
    beforeEach(() => {
        mocks.auth.mockReset();
        mocks.auth.mockReturnValue({ ok: true, email: 'dev@example.com', via: 'bearer' });
    });

    it('rejects unauthenticated requests', async () => {
        mocks.auth.mockReturnValue({ ok: false, status: 401, error: 'Unauthorized' });
        const response = await GET(new NextRequest('http://localhost/api/ai/models'));
        expect(response.status).toBe(401);
    });

    it('returns registry labels for session auth', async () => {
        const response = await GET(new NextRequest('http://localhost/api/ai/models', {
            headers: { Authorization: 'Bearer fixture' },
        }));
        expect(response.status).toBe(200);
        const body = (await response.json()) as { models: { label: string }[] };
        expect(body.models.length).toBeGreaterThan(0);
        expect(body.models[0].label).toBeTruthy();
    });
});
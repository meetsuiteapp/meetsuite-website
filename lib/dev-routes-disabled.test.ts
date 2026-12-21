import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as devLogin } from '../app/api/auth/dev-login/route';
import { POST as generateToken } from '../app/api/auth/generate-token/route';
import { POST as desktopHandoff } from '../app/api/auth/desktop-handoff/route';

const req = (path: string) => new NextRequest(`http://localhost${path}`, { method: 'POST', body: JSON.stringify({ email: 'a@example.com', password: 'x' }), headers: { 'Content-Type': 'application/json' } });

describe('development-only authentication is unreachable in production', () => {
    afterEach(() => vi.unstubAllEnvs());
    it.each([
        ['dev-login', devLogin, 404],
        ['generate-token', generateToken, 410],
        ['desktop-handoff', desktopHandoff, 410],
    ] as const)('%s refuses with %i', async (name, handler, status) => {
        vi.stubEnv('NODE_ENV', 'production');
        const response = await handler(req(`/api/auth/${name}`));
        expect(response.status).toBe(status);
    });
});

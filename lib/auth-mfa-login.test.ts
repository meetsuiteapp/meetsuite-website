import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';

const mocks = vi.hoisted(() => ({ findUser: vi.fn(), verifyMfa: vi.fn(), createSession: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { user: { findUnique: mocks.findUser } } }));
vi.mock('@/lib/mfa-auth', () => ({ verifyUserMfa: mocks.verifyMfa }));
vi.mock('@/lib/auth-config', () => ({ assertAuthConfigured: () => ({ ok: true }), getAuthConfig: () => ({ bcryptCost: 4 }) }));
vi.mock('@/lib/auth-audit', () => ({ writeAuthAuditLog: vi.fn() }));
vi.mock('@/lib/auth-session-db', () => ({ createUserSession: mocks.createSession, clientIpHash: () => 'ip', resolveSessionFromRequest: vi.fn() }));
vi.mock('@/lib/web-session', () => ({ setSessionCookieOnResponse: vi.fn() }));
vi.mock('./transactional-email', () => ({ emailDeliveryConfigured: () => true, sendAccountEmail: vi.fn() }));
import { signInWithPassword } from './auth-route';
import { _resetRateLimitStoreForTests } from './rate-limit';

const request = () => new NextRequest('http://localhost/api/auth/login', { method: 'POST' });
const userRow = (totpSecret: string | null) => ({ id: 'u1', email: 'a@example.com', name: 'A', status: 'active', emailVerifiedAt: new Date(), passwordHash: bcrypt.hashSync('correct-horse1', 4), totpSecret });

describe('password sign-in with two-step verification', () => {
    beforeEach(() => {
        _resetRateLimitStoreForTests();
        mocks.findUser.mockReset(); mocks.verifyMfa.mockReset(); mocks.createSession.mockReset();
        mocks.createSession.mockResolvedValue({ sessionToken: 's', refreshToken: 'r', familyId: 'f' });
    });

    it('does not create a session from a correct password alone', async () => {
        mocks.findUser.mockResolvedValue(userRow('encrypted'));
        const response = await signInWithPassword(request(), 'a@example.com', 'correct-horse1', true);
        expect(response.status).toBe(401);
        expect((await response.json()).mfaRequired).toBe(true);
        expect(mocks.createSession).not.toHaveBeenCalled();
    });

    it('rejects a wrong authenticator code', async () => {
        mocks.findUser.mockResolvedValue(userRow('encrypted'));
        mocks.verifyMfa.mockResolvedValue(false);
        const response = await signInWithPassword(request(), 'a@example.com', 'correct-horse1', true, '000000');
        expect(response.status).toBe(401);
        expect(mocks.createSession).not.toHaveBeenCalled();
    });

    it('signs in with the right password and code', async () => {
        mocks.findUser.mockResolvedValue(userRow('encrypted'));
        mocks.verifyMfa.mockResolvedValue(true);
        const response = await signInWithPassword(request(), 'a@example.com', 'correct-horse1', true, '123456');
        expect(response.status).toBe(200);
        expect(mocks.createSession).toHaveBeenCalledTimes(1);
    });

    it('does not ask accounts without two-step verification for a code', async () => {
        mocks.findUser.mockResolvedValue(userRow(null));
        expect((await signInWithPassword(request(), 'a@example.com', 'correct-horse1', true)).status).toBe(200);
        expect(mocks.verifyMfa).not.toHaveBeenCalled();
    });

    it('checks the code only after the password is correct', async () => {
        mocks.findUser.mockResolvedValue(userRow('encrypted'));
        const response = await signInWithPassword(request(), 'a@example.com', 'wrong-password1', true, '123456');
        expect(response.status).toBe(401);
        expect(mocks.verifyMfa).not.toHaveBeenCalled();
    });
});

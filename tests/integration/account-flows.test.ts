/**
 * End-to-end account flows against a REAL Postgres database (no Prisma mocks).
 * Covers what mocks cannot: raw SQL, row locks, atomic claims and the baseline migration.
 * Needs DATABASE_URL pointing at a disposable database: use `npm run test:integration` from the repo root.
 */
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { createUserSession, rotateRefreshToken } from '@/lib/auth-session-db';
import { decryptTotp, encryptTotp, totpCode } from '@/lib/totp';
import { generatePasswordResetToken } from '@/lib/password-reset';
import { sharedRateLimit } from '@/lib/rate-limit';
import { providerAccess } from '@/lib/provider-access';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as mfa } from '@/app/api/auth/mfa/route';
import { POST as resetPassword } from '@/app/api/auth/reset-password/route';
import { POST as changePassword } from '@/app/api/auth/change-password/route';
import { POST as desktopAuthorize } from '@/app/api/auth/desktop-authorize/route';
import { POST as desktopExchange } from '@/app/api/auth/desktop-exchange/route';
import { POST as meetingStart, PATCH as meetingFinish } from '@/app/api/account/meeting/route';
import { GET as usageGet } from '@/app/api/account/usage/route';
import { POST as contactPost } from '@/app/api/contact/route';
import { POST as waitlistPost } from '@/app/api/waitlist/route';
// Anonymous public forms: an empty cookie jar stands in for Next's request scope.
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, getAll: () => [], has: () => false }), headers: async () => new Headers() }));

process.env.DEV_AUTH_SECRET = 'integration-secret-0123456789abcdef';
process.env.AUTH_BCRYPT_COST = '4';

const PASSWORD = 'correct-horse-battery1';
let counter = 0;
const unique = () => `${Date.now().toString(36)}${(counter++).toString(36)}${randomBytes(3).toString('hex')}`;
const json = (url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}) =>
    new NextRequest(`http://localhost${url}`, {
        method: init.method ?? 'POST',
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.0.${counter % 250}.${(counter * 7) % 250}`, ...init.headers },
    });

async function createUser(overrides: { plan?: string } = {}) {
    const email = `it-${unique()}@example.com`;
    const user = await prisma.user.create({ data: { email, name: 'Integration', passwordHash: bcrypt.hashSync(PASSWORD, 4), emailVerifiedAt: new Date(), ...overrides } });
    return user;
}
async function webSession(userId: string) {
    const tokens = await createUserSession(userId, { remember: true });
    return { cookie: `ms_session=${tokens.sessionToken}`, ...tokens };
}
const currentCode = (secret: Buffer, offset = 0) => totpCode(secret, Math.floor(Date.now() / 30_000) + offset);

afterEach(() => vi.unstubAllEnvs());
afterAll(async () => { await prisma.$disconnect(); });

describe('baseline schema', () => {
    it('has the columns the code depends on', async () => {
        const user = await createUser();
        const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        expect(row.totpRecovery).toEqual([]);
        expect(row.monthlyCallCount).toBe(0);
        expect(row.plan).toBe('free');
    });
});

describe('two-step verification', () => {
    it('enrolls, then requires a code (or a single-use recovery code) to sign in', async () => {
        const user = await createUser();
        const { cookie } = await webSession(user.id);

        const begin = await mfa(json('/api/auth/mfa', { body: { action: 'begin', password: PASSWORD }, headers: { cookie } }));
        expect(begin.status).toBe(200);
        const pending = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        const secret = decryptTotp(pending.totpPending!);

        const enable = await mfa(json('/api/auth/mfa', { body: { action: 'enable', code: currentCode(secret) }, headers: { cookie } }));
        expect(enable.status).toBe(200);
        const { recoveryCodes } = await enable.json();
        expect(recoveryCodes).toHaveLength(8);

        const withoutCode = await login(json('/api/auth/login', { body: { email: user.email, password: PASSWORD } }));
        expect(withoutCode.status).toBe(401);
        expect((await withoutCode.json()).mfaRequired).toBe(true);

        const wrong = await login(json('/api/auth/login', { body: { email: user.email, password: PASSWORD, code: '000000' } }));
        expect(wrong.status).toBe(401);

        // The enrolment code's time step is spent; the next step is inside the accepted window.
        const nextStepCode = currentCode(secret, 1);
        const ok = await login(json('/api/auth/login', { body: { email: user.email, password: PASSWORD, code: nextStepCode } }));
        expect(ok.status).toBe(200);
        const replay = await login(json('/api/auth/login', { body: { email: user.email, password: PASSWORD, code: nextStepCode } }));
        expect(replay.status).toBe(401);

        const viaRecovery = await login(json('/api/auth/login', { body: { email: user.email, password: PASSWORD, code: recoveryCodes[0] } }));
        expect(viaRecovery.status).toBe(200);
        const reused = await login(json('/api/auth/login', { body: { email: user.email, password: PASSWORD, code: recoveryCodes[0] } }));
        expect(reused.status).toBe(401);
        expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).totpRecovery).toHaveLength(7);
    });

    it('requires the code to reset a password and revokes every session afterwards', async () => {
        const user = await createUser();
        const secretBytes = randomBytes(20);
        await prisma.user.update({ where: { id: user.id }, data: { totpSecret: encryptTotp(secretBytes) } });
        const session = await webSession(user.id);
        const reset = generatePasswordResetToken();
        await prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: reset.hash, expiresAt: reset.expiresAt } });

        const missing = await resetPassword(json('/api/auth/reset-password', { body: { token: reset.raw, newPassword: 'brand-new-pass1' } }));
        expect(missing.status).toBe(400);
        expect((await missing.json()).mfaRequired).toBe(true);

        const done = await resetPassword(json('/api/auth/reset-password', { body: { token: reset.raw, newPassword: 'brand-new-pass1', code: currentCode(secretBytes) } }));
        expect(done.status).toBe(200);
        const sessions = await prisma.authSession.findMany({ where: { userId: user.id } });
        expect(sessions.every(s => s.revokedAt)).toBe(true);
        expect(session.sessionToken).toBeTruthy();
    });
});

describe('sessions', () => {
    it('change-password keeps the current session and revokes the others', async () => {
        const user = await createUser();
        const current = await webSession(user.id);
        const other = await webSession(user.id);
        const response = await changePassword(json('/api/auth/change-password', { body: { currentPassword: PASSWORD, newPassword: 'another-pass-2' }, headers: { cookie: current.cookie } }));
        expect(response.status).toBe(200);
        const rows = await prisma.authSession.findMany({ where: { userId: user.id } });
        const hash = (t: string) => createHash('sha256').update(t).digest('hex');
        expect(rows.find(r => r.tokenHash === hash(current.sessionToken))?.revokedAt).toBeNull();
        expect(rows.find(r => r.tokenHash === hash(other.sessionToken))?.revokedAt).not.toBeNull();
    });

    it('lets only one of two concurrent refreshes win', async () => {
        const user = await createUser();
        const { refreshToken } = await createUserSession(user.id, { remember: true });
        const results = await Promise.all([rotateRefreshToken(refreshToken, {}), rotateRefreshToken(refreshToken, {})]);
        expect(results.filter(r => r.ok)).toHaveLength(1);
    });
});

describe('desktop sign-in and metered meetings', () => {
    async function desktopBearer(userId: string) {
        const { cookie } = await webSession(userId);
        const verifier = randomBytes(32).toString('base64url');
        const challenge = createHash('sha256').update(verifier).digest('base64url');
        const state = randomBytes(32).toString('base64url');
        const authorize = await desktopAuthorize(json('/api/auth/desktop-authorize', { body: { challenge, state }, headers: { cookie } }));
        expect(authorize.status).toBe(200);
        const { code } = await authorize.json();
        const exchange = await desktopExchange(json('/api/auth/desktop-exchange', { body: { code, verifier } }));
        expect(exchange.status).toBe(200);
        const { token } = await exchange.json();
        const reuse = await desktopExchange(json('/api/auth/desktop-exchange', { body: { code, verifier } }));
        expect(reuse.status).toBe(401);
        const wrongVerifier = await desktopAuthorize(json('/api/auth/desktop-authorize', { body: { challenge, state }, headers: { cookie } }));
        const second = (await wrongVerifier.json()).code;
        const bad = await desktopExchange(json('/api/auth/desktop-exchange', { body: { code: second, verifier: randomBytes(32).toString('base64url') } }));
        expect(bad.status).toBe(401);
        return { Authorization: `Bearer ${token}` };
    }
    const start = (headers: Record<string, string>, id = crypto.randomUUID()) => meetingStart(json('/api/account/meeting', { body: { id, title: 'Call' }, headers }));

    const finish = (headers: Record<string, string>, id: string, action?: 'activate' | 'complete') => meetingFinish(json('/api/account/meeting', { method: 'PATCH', body: { id, ...(action ? { action } : {}) }, headers }));
    const calls = async (userId: string) => (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).monthlyCallCount;
    const status = async (id: string) => (await prisma.callSession.findFirstOrThrow({ where: { desktopSessionId: id } })).status;

    it('never lets concurrent reservations or activations exceed the plan cap', async () => {
        const user = await createUser();
        const headers = await desktopBearer(user.id);
        const ids = Array.from({ length: 6 }, () => crypto.randomUUID());
        const results = await Promise.all(ids.map(id => start(headers, id)));
        expect(results.filter(r => r.status === 200)).toHaveLength(3);
        expect(results.filter(r => r.status === 402)).toHaveLength(3);
        expect(await calls(user.id)).toBe(0); // reserving never charges
        const accepted = ids.filter((_, i) => results[i].status === 200);
        await Promise.all(accepted.map(id => finish(headers, id, 'activate')));
        expect(await calls(user.id)).toBe(3);
    });

    it('does not charge a meeting that never became active, and frees its capacity', async () => {
        const user = await createUser();
        const headers = await desktopBearer(user.id);
        const id = crypto.randomUUID();
        expect((await start(headers, id)).status).toBe(200);
        expect((await finish(headers, id, 'complete')).status).toBe(200); // failed start -> cancelled
        expect(await status(id)).toBe('cancelled');
        expect(await calls(user.id)).toBe(0);
        expect((await finish(headers, id, 'activate')).status).toBe(409); // a cancelled start cannot be resurrected
        expect(await calls(user.id)).toBe(0);
    });

    it('charges exactly once, however often start/activate/stop are repeated', async () => {
        const user = await createUser();
        const headers = await desktopBearer(user.id);
        const id = crypto.randomUUID();
        const starts = await Promise.all([start(headers, id), start(headers, id), start(headers, id)]);
        expect(starts.every(r => r.status === 200)).toBe(true);
        const activations = await Promise.all([finish(headers, id, 'activate'), finish(headers, id, 'activate'), finish(headers, id, 'activate')]);
        expect(activations.every(r => r.status === 200)).toBe(true);
        expect(await calls(user.id)).toBe(1);
        expect(await status(id)).toBe('active');
        expect((await finish(headers, id, 'complete')).status).toBe(200);
        expect((await finish(headers, id, 'complete')).status).toBe(200);
        expect(await status(id)).toBe('completed');
        expect(await calls(user.id)).toBe(1);
        expect((await start(headers, id)).status).toBe(409); // an ended meeting cannot be restarted
    });

    it('cannot refund a charged meeting, whatever the client sends', async () => {
        const user = await createUser();
        const headers = await desktopBearer(user.id);
        const id = crypto.randomUUID();
        await start(headers, id);
        await finish(headers, id, 'activate');
        const attempt = await meetingFinish(json('/api/account/meeting', { method: 'PATCH', body: { id, failedStart: true }, headers }));
        expect(attempt.status).toBe(200);
        expect(await calls(user.id)).toBe(1);
        expect(await status(id)).toBe('completed');
    });

    it('expires stale reservations: no charge, no activation, capacity released', async () => {
        const user = await createUser();
        const headers = await desktopBearer(user.id);
        const id = crypto.randomUUID();
        await start(headers, id);
        await prisma.callSession.updateMany({ where: { desktopSessionId: id }, data: { startedAt: new Date(Date.now() - 10 * 60_000) } });
        expect((await finish(headers, id, 'activate')).status).toBe(409);
        expect(await status(id)).toBe('expired');
        expect(await calls(user.id)).toBe(0);
        const ids = Array.from({ length: 3 }, () => crypto.randomUUID());
        expect((await Promise.all(ids.map(i => start(headers, i)))).every(r => r.status === 200)).toBe(true);
    });

    it("keeps accounts isolated: one account cannot activate or end another's meeting", async () => {
        const [a, b] = [await createUser(), await createUser()];
        const [ha, hb] = [await desktopBearer(a.id), await desktopBearer(b.id)];
        const id = crypto.randomUUID();
        await start(ha, id);
        expect((await finish(hb, id, 'activate')).status).toBe(404);
        expect(await status(id)).toBe('reserved');
        expect(await calls(a.id)).toBe(0);
        expect(await calls(b.id)).toBe(0);
    });

    it('completes meetings abandoned without Stop after the live window, keeping the charge and an unknown duration', async () => {
        const user = await createUser();
        const headers = await desktopBearer(user.id);
        const [stale, recent] = [crypto.randomUUID(), crypto.randomUUID()];
        for (const id of [stale, recent]) { await start(headers, id); await finish(headers, id, 'activate'); }
        await prisma.callSession.updateMany({ where: { desktopSessionId: stale }, data: { activatedAt: new Date(Date.now() - 13 * 3600_000) } });
        expect(await status(stale)).toBe('active');
        await start(headers, crypto.randomUUID()); // any new reservation runs the sweep
        const row = await prisma.callSession.findFirstOrThrow({ where: { desktopSessionId: stale } });
        expect(row.status).toBe('completed');
        expect(row.sttSeconds).toBeNull();
        expect(row.durationMin).toBeNull();
        expect(await status(recent)).toBe('active'); // a meeting inside the window is untouched
        expect(await calls(user.id)).toBe(2); // charges are never reversed
    });

    it('measures transcription seconds on the server and totals them per billing period', async () => {
        const user = await createUser();
        await prisma.user.update({ where: { id: user.id }, data: { usagePeriodStart: new Date(Date.now() - 20 * 24 * 3600_000) } });
        const headers = await desktopBearer(user.id);
        const usedBefore = async () => (await (await usageGet(json('/api/account/usage', { method: 'GET', headers }))).json()).sttMonthlySecondsUsed as number;
        expect(await usedBefore()).toBe(0);
        const ids = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
        for (const id of ids) await start(headers, id), await finish(headers, id, 'activate');
        await prisma.callSession.updateMany({ where: { desktopSessionId: ids[0] }, data: { activatedAt: new Date(Date.now() - 600_000) } });
        await prisma.callSession.updateMany({ where: { desktopSessionId: ids[1] }, data: { activatedAt: new Date(Date.now() - 120_000) } });
        // A client cannot influence the figure: extra fields are ignored and repeats are idempotent.
        await meetingFinish(json('/api/account/meeting', { method: 'PATCH', body: { id: ids[0], sttSeconds: 999999 }, headers }));
        await meetingFinish(json('/api/account/meeting', { method: 'PATCH', body: { id: ids[0] }, headers }));
        await finish(headers, ids[1], 'complete');
        const [a, b] = await Promise.all(ids.slice(0, 2).map(id => prisma.callSession.findFirstOrThrow({ where: { desktopSessionId: id } })));
        expect(Math.abs((a.sttSeconds ?? 0) - 600)).toBeLessThan(5);
        expect(Math.abs((b.sttSeconds ?? 0) - 120)).toBeLessThan(5);
        expect(Math.abs((await usedBefore()) - 720)).toBeLessThan(8); // the still-active third meeting is not counted yet
        await prisma.callSession.updateMany({ where: { desktopSessionId: ids[0] }, data: { activatedAt: new Date(Date.now() - 40 * 24 * 3600_000) } });
        expect(Math.abs((await usedBefore()) - 120)).toBeLessThan(8); // a meeting from a previous period is excluded
    });

    it('authorizes provider calls per meeting and state (production rules)', async () => {
        const [user, other] = [await createUser(), await createUser()];
        const headers = await desktopBearer(user.id);
        vi.stubEnv('NODE_ENV', 'production');
        expect((await providerAccess(user.email, 'answer'))?.status).toBe(402); // no meeting id
        const id = crypto.randomUUID();
        expect((await start(headers, id)).status).toBe(200);
        expect(await providerAccess(user.email, 'speech', id)).toBeNull(); // credential while starting
        expect((await providerAccess(user.email, 'answer', id))?.status).toBe(402); // not active yet
        expect((await finish(headers, id, 'activate')).status).toBe(200);
        expect(await providerAccess(user.email, 'answer', id)).toBeNull();
        expect(await providerAccess(user.email, 'translation', id)).toBeNull();
        expect((await providerAccess(other.email, 'answer', id))?.status).toBe(402); // another account's meeting
        await finish(headers, id, 'complete');
        expect((await providerAccess(user.email, 'answer', id))?.status).toBe(402);
        expect((await providerAccess(user.email, 'speech', id))?.status).toBe(402);
        expect(await providerAccess(user.email, 'analysis', id)).toBeNull(); // post-call still allowed
    });
});

describe('shared rate limiter (production SQL)', () => {
    it('counts atomically across concurrent callers', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        const key = `it-limit-${unique()}`;
        const results = await Promise.all(Array.from({ length: 10 }, () => sharedRateLimit(key, 4, 60_000)));
        expect(results.filter(r => r.ok)).toHaveLength(4);
    });
});

describe('public forms persist to the database', () => {
    it('stores a contact message and rejects an invalid one without writing', async () => {
        const email = `it-${unique()}@example.com`;
        const bad = await contactPost(json('/api/contact', { body: { name: 'A', email, message: 'short', consent: true } }));
        expect(bad.status).toBe(400);
        expect(await prisma.contactMessage.count({ where: { email } })).toBe(0);
        const ok = await contactPost(json('/api/contact', { body: { name: 'Test Person', email, topic: 'Something else', message: 'This is a long enough test message.', consent: true } }));
        expect(ok.status).toBe(200);
        expect(await prisma.contactMessage.count({ where: { email } })).toBe(1);
        const noConsent = await contactPost(json('/api/contact', { body: { name: 'Test Person', email, message: 'This is a long enough test message.', consent: false } }));
        expect(noConsent.status).toBe(400);
    });

    it('stores a waitlist email once, however often it is submitted', async () => {
        const email = `it-${unique()}@example.com`.toUpperCase();
        for (let i = 0; i < 3; i++) expect((await waitlistPost(json('/api/waitlist', { body: { email } }))).status).toBe(200);
        expect(await prisma.waitlistEntry.count({ where: { email: email.toLowerCase() } })).toBe(1);
        expect((await waitlistPost(json('/api/waitlist', { body: { email: 'nope' } }))).status).toBe(400);
    });
});

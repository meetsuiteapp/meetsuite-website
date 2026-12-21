import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ findUnique: vi.fn(), updateMany: vi.fn(), executeRaw: vi.fn() }));
vi.mock('./prisma', () => ({ prisma: { user: { findUnique: mocks.findUnique, updateMany: mocks.updateMany }, $executeRaw: mocks.executeRaw } }));
vi.mock('./totp', () => ({ decryptTotp: () => Buffer.alloc(20), validTotpStep: (_s: Buffer, code: string) => (code === '123456' ? 10 : null) }));
import { generateRecoveryCodes, recoveryHash, verifyUserMfa } from './mfa-auth';

describe('recovery codes', () => {
    beforeEach(() => { mocks.findUnique.mockReset(); mocks.updateMany.mockReset(); mocks.executeRaw.mockReset(); });

    it('creates eight distinct formatted codes whose stored hashes match', () => {
        const { codes, hashes } = generateRecoveryCodes();
        expect(codes).toHaveLength(8);
        expect(new Set(codes).size).toBe(8);
        for (const code of codes) expect(code).toMatch(/^[a-z2-9]{5}-[a-z2-9]{5}$/);
        expect(hashes).toEqual(codes.map(recoveryHash));
        expect(hashes.every(hash => /^[a-f0-9]{64}$/.test(hash))).toBe(true);
    });

    it('treats case and the dash as insignificant', () => {
        expect(recoveryHash('ABCDE-FGHJK')).toBe(recoveryHash('abcdefghjk'));
    });

    it('accepts accounts without two-step verification', async () => {
        mocks.findUnique.mockResolvedValue({ totpSecret: null });
        expect(await verifyUserMfa('u', 'anything')).toBe(true);
    });

    it('consumes a recovery code once', async () => {
        mocks.findUnique.mockResolvedValue({ totpSecret: 'enc' });
        mocks.executeRaw.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
        expect(await verifyUserMfa('u', 'abcde-fghjk')).toBe(true);
        expect(await verifyUserMfa('u', 'abcde-fghjk')).toBe(false);
    });

    it('rejects malformed codes without touching the database', async () => {
        mocks.findUnique.mockResolvedValue({ totpSecret: 'enc' });
        expect(await verifyUserMfa('u', '12345')).toBe(false);
        expect(await verifyUserMfa('u', 'too-short')).toBe(false);
        expect(mocks.executeRaw).not.toHaveBeenCalled();
    });

    it('rejects a replayed authenticator step', async () => {
        mocks.findUnique.mockResolvedValue({ totpSecret: 'enc' });
        mocks.updateMany.mockResolvedValue({ count: 0 });
        expect(await verifyUserMfa('u', '123456')).toBe(false);
        mocks.updateMany.mockResolvedValue({ count: 1 });
        expect(await verifyUserMfa('u', '123456')).toBe(true);
    });
});

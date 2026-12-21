import { createHash, randomBytes } from 'node:crypto';
import { prisma } from './prisma';
import { decryptTotp, validTotpStep } from './totp';

const RECOVERY_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const RECOVERY_CODE_COUNT = 8;

const normalizeRecovery = (code: string) => code.toLowerCase().replace(/[^a-z0-9]/g, '');
export const recoveryHash = (code: string) => createHash('sha256').update('meetsuite-recovery:' + normalizeRecovery(code)).digest('hex');

/** Single-use backup codes shown once; only their hashes are stored. */
export function generateRecoveryCodes(): { codes: string[]; hashes: string[] } {
    const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () => {
        const bytes = randomBytes(10);
        const chars = Array.from(bytes, byte => RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length]).join('');
        return `${chars.slice(0, 5)}-${chars.slice(5)}`;
    });
    return { codes, hashes: codes.map(recoveryHash) };
}

/**
 * Accepts a six-digit authenticator code (each time step usable once) or a single-use recovery code.
 * Accounts without two-step verification always pass.
 */
export async function verifyUserMfa(userId: string, code: string): Promise<boolean> {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { totpSecret: true } });
    if (!user?.totpSecret) return true;
    const trimmed = code.trim();
    if (/^\d{6}$/.test(trimmed)) {
        const step = validTotpStep(decryptTotp(user.totpSecret), trimmed);
        if (step === null) return false;
        const result = await prisma.user.updateMany({ where: { id: userId, totpSecret: user.totpSecret, totpLastStep: { lt: step } }, data: { totpLastStep: step } });
        return result.count === 1;
    }
    if (normalizeRecovery(trimmed).length !== 10) return false;
    const hash = recoveryHash(trimmed);
    // Removing the hash is the atomic claim, so a code cannot be used twice concurrently.
    const removed = await prisma.$executeRaw`UPDATE users SET totp_recovery = array_remove(totp_recovery, ${hash}) WHERE id = ${userId} AND ${hash} = ANY(totp_recovery)`;
    return removed === 1;
}

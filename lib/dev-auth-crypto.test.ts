import { describe, expect, it } from 'vitest';
import { issueDevDesktopToken, verifyDevDesktopToken } from '@/lib/dev-auth-crypto';

const SECRET = 'test-secret-min-16-chars';

describe('desktop handoff token', () => {
    it('issues and verifies HMAC token', () => {
        const { token } = issueDevDesktopToken('dev@example.com', SECRET, 60_000);
        const payload = verifyDevDesktopToken(token, SECRET);
        expect(payload?.email).toBe('dev@example.com');
    });

    it('rejects tampered token', () => {
        const { token } = issueDevDesktopToken('dev@example.com', SECRET, 60_000);
        const bad = `${token}x`;
        expect(verifyDevDesktopToken(bad, SECRET)).toBeNull();
    });

    it('rejects wrong secret', () => {
        const { token } = issueDevDesktopToken('dev@example.com', SECRET, 60_000);
        expect(verifyDevDesktopToken(token, 'other-secret-min-16c')).toBeNull();
    });
});
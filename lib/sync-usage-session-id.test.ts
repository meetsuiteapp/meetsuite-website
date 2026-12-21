import { describe, expect, it } from 'vitest';
import { normalizeDesktopSessionId } from './sync-usage-session-id';

describe('normalizeDesktopSessionId', () => {
    it('accepts desktop record ids', () => {
        expect(normalizeDesktopSessionId('sess-abc-123', new Date('2025-01-01T00:00:00.000Z'), 'QBR')).toBe(
            'sess-abc-123',
        );
    });

    it('derives a stable hash when id is missing', () => {
        const started = new Date('2025-06-01T12:00:00.000Z');
        const a = normalizeDesktopSessionId(undefined, started, 'Renewal call');
        const b = normalizeDesktopSessionId(undefined, started, 'Renewal call');
        const c = normalizeDesktopSessionId(undefined, started, 'Other call');
        expect(a).toMatch(/^stable:[a-f0-9]{40}$/);
        expect(a).toBe(b);
        expect(a).not.toBe(c);
    });

    it('rejects invalid id strings', () => {
        expect(
            normalizeDesktopSessionId('bad id with spaces', new Date(), 'Title'),
        ).toMatch(/^stable:/);
    });
});
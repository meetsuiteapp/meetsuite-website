import { describe, expect, it } from 'vitest';
import { extractContextQuickPins } from './context-pins-extract';

describe('extractContextQuickPins', () => {
    it('extracts price and date pins', () => {
        const pins = extractContextQuickPins('Renewal is $12,000 on Jan 15, 2026.', null);
        expect(pins.some((p) => p.includes('$12,000'))).toBe(true);
        expect(pins.some((p) => /Jan/.test(p))).toBe(true);
    });
});
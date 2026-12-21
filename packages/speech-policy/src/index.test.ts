import { describe, expect, it } from 'vitest';
import {
    buildLowConfidenceClarifyingGlance,
    clampWordCount,
    enforceSpeechPolicy,
    stripBlocklistPhrases,
} from './index';

describe('speech-policy', () => {
    it('clamps glance length', () => {
        const long = 'one two three four five six seven eight nine ten eleven twelve';
        expect(enforceSpeechPolicy(long, 'glance').split(/\s+/).length).toBeLessThanOrEqual(20);
    });

    it('strips blocklisted openers', () => {
        expect(stripBlocklistPhrases('Certainly we can ship next week')).toBe(
            'we can ship next week',
        );
    });

    it('clampWordCount handles empty', () => {
        expect(clampWordCount('  ', 5)).toBe('');
    });

    it('builds a short low-confidence clarifying glance', () => {
        const line = buildLowConfidenceClarifyingGlance(
            'we can start the pilot in two weeks with your procurement team',
        );
        expect(line.split(/\s+/).length).toBeLessThanOrEqual(15);
    });
});
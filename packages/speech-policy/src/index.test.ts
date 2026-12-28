import { describe, expect, it } from 'vitest';
import {
    AnswerPolicyStream,
    buildLowConfidenceClarifyingGlance,
    clampWordCount,
    enforceSpeechPolicy,
    stripBlocklistPhrases,
    trimToCompleteSentence,
    type SpeechMode,
} from './index';

describe('speech-policy', () => {
    it('finishes the sentence that crosses the word target instead of cutting it', () => {
        const sentence = "It's a six-week rollout in three phases, and after launch you'll have a named success manager for the first 90 days.";
        expect(enforceSpeechPolicy(`${sentence} After that, support is 24/7.`, 'glance')).toBe(sentence);
        expect(enforceSpeechPolicy(sentence, 'glance')).toBe(sentence);
    });

    it('leaves short answers alone', () => {
        expect(enforceSpeechPolicy('Yes. We can do Friday.', 'glance')).toBe('Yes. We can do Friday.');
    });

    it('does not treat decimals or abbreviations as the end of a sentence', () => {
        const words = Array(19).fill('word').join(' ');
        expect(enforceSpeechPolicy(`${words} for $4.5 per seat. Extra.`, 'glance')).toBe(`${words} for $4.5 per seat.`);
        expect(enforceSpeechPolicy(`${words} with Dr. Shah today. Extra.`, 'glance')).toBe(`${words} with Dr. Shah today.`);
    });

    it('bounds a runaway sentence and never ends inside a word', () => {
        const result = enforceSpeechPolicy(Array(200).fill('word').join(' '), 'glance');
        expect(result.endsWith('word\u2026')).toBe(true);
    });

    it('trims a token-limited answer to its last complete sentence in any script', () => {
        expect(trimToCompleteSentence('First point. Second poi')).toBe('First point.');
        expect(trimToCompleteSentence('\u53ef\u4ee5\u3002\u6211\u4eec\u4f1a')).toBe('\u53ef\u4ee5\u3002');
        expect(trimToCompleteSentence('No finished sentence he')).toBe('No finished sentence\u2026');
    });

    it('strips blocklisted openers', () => {
        expect(stripBlocklistPhrases('Certainly we can ship next week')).toBe(
            'We can ship next week',
        );
        expect(stripBlocklistPhrases('Great question \u2014 the rollout is six weeks.')).toBe('The rollout is six weeks.');
        expect(stripBlocklistPhrases('It\u2019s important to note that pricing is fixed.')).toBe('Pricing is fixed.');
    });

    it('keeps words that only start like an opener, and answers that are nothing else', () => {
        expect(stripBlocklistPhrases("Certainly's fine")).toBe("Certainly's fine");
        expect(stripBlocklistPhrases('Robust support is included.')).toBe('Robust support is included.');
        expect(stripBlocklistPhrases('Absolutely.')).toBe('Absolutely.');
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

describe('AnswerPolicyStream', () => {
    /** Replays an answer in small pieces and records what a reader would see after each one. */
    function replay(text: string, mode: SpeechMode, size = 3, truncated = false) {
        const stream = new AnswerPolicyStream(mode), frames: string[] = [];
        let shown = '';
        const apply = (update: ReturnType<AnswerPolicyStream['push']>) => {
            if (!update) return;
            shown = update.replace ? update.content : shown + update.content;
            frames.push(shown);
        };
        for (let i = 0; i < text.length && !stream.done; i += size) apply(stream.push(text.slice(i, i + size)));
        apply(stream.finish(truncated));
        return { shown, frames, done: stream.done };
    }

    const long = 'We can start in two weeks and finish the whole rollout in six weeks, with a named manager for the first 90 days. Then support is 24/7.';

    it.each([1, 3, 7, 400])('ends on a whole sentence for any chunk size (%i)', size => {
        const { shown } = replay(long, 'glance', size);
        expect(shown).toBe('We can start in two weeks and finish the whole rollout in six weeks, with a named manager for the first 90 days.');
    });

    it.each([1, 3, 7])('never shows an opener and never rewrites visible text (%i)', size => {
        const { shown, frames } = replay('Great question \u2014 the rollout takes six weeks.', 'speak', size);
        expect(shown).toBe('The rollout takes six weeks.');
        frames.forEach((frame, i) => { if (i) expect(frame.startsWith(frames[i - 1]!)).toBe(true); });
        expect(frames.some(frame => /great/i.test(frame))).toBe(false);
    });

    it('shows ordinary text immediately', () => {
        expect(new AnswerPolicyStream('speak').push('Scale')).toEqual({ content: 'Scale', replace: false });
    });

    it('still delivers an answer that is only an opener or only a held-back prefix', () => {
        expect(replay('Absolutely.', 'glance').shown).toBe('Absolutely.');
        expect(replay('It', 'glance').shown).toBe('It');
    });

    it('drops the unfinished sentence when the provider hits its token limit', () => {
        expect(replay('We can do Friday. The next st', 'speak', 3, true).shown).toBe('We can do Friday.');
    });
});

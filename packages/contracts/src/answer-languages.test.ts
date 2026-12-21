import { describe, expect, it } from 'vitest';
import {
    ANSWER_LANGUAGE_HINDI_ENGLISH_LABEL,
    ANSWER_LANGUAGES,
    ANSWER_LANGUAGE_CATALOG,
    DEFAULT_ANSWER_LANGUAGE,
    groupAnswerLanguages,
    isAllowedAnswerLanguage,
} from './answer-languages';
import { DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG } from './deepgram-stt';

describe('answer languages', () => {
    it('includes worldwide catalog minus STT-only multilingual labels, plus Hindi-English', () => {
        expect(ANSWER_LANGUAGES).toContain('English');
        expect(ANSWER_LANGUAGES).toContain('Spanish');
        expect(ANSWER_LANGUAGES).toContain(ANSWER_LANGUAGE_HINDI_ENGLISH_LABEL);
        expect(ANSWER_LANGUAGES).not.toContain('Multilingual (recommended)');
        expect(ANSWER_LANGUAGES).not.toContain('Hindi-English mix');
        expect(ANSWER_LANGUAGES.length).toBe(
            DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG.length -
                2 /* Multilingual + Hindi-English mix */ +
                1 /* Hindi-English */,
        );
    });

    it('groups without dropping options', () => {
        const grouped = groupAnswerLanguages();
        const flat = grouped.flatMap((group) => group.options);
        expect(flat.length).toBe(ANSWER_LANGUAGE_CATALOG.length);
        expect(grouped[0]?.region).toBe('Recommended');
        expect(grouped[0]?.options).toContain(ANSWER_LANGUAGE_HINDI_ENGLISH_LABEL);
    });

    it('validates allowed labels', () => {
        expect(isAllowedAnswerLanguage('Japanese')).toBe(true);
        expect(isAllowedAnswerLanguage('Hindi-English')).toBe(true);
        expect(isAllowedAnswerLanguage('arbitrary instruction')).toBe(false);
        expect(DEFAULT_ANSWER_LANGUAGE).toBe('English');
    });
});
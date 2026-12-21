import { describe, expect, it } from 'vitest';
import {
    DEEPGRAM_ENDPOINTING_MS,
    DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG,
    DEEPGRAM_TRANSCRIPTION_LANGUAGES,
    DEEPGRAM_UTTERANCE_END_MS,
    deepgramLanguageCodeFromLabel,
    groupDeepgramTranscriptionLanguages,
    parseDeepgramEndpointingMs,
    parseDeepgramUtteranceEndMs,
} from './deepgram-stt';

describe('deepgram live timing defaults', () => {
    it('uses faster defaults with env clamping', () => {
        expect(DEEPGRAM_UTTERANCE_END_MS).toBe(1_000);
        expect(DEEPGRAM_ENDPOINTING_MS).toBe(300);
        expect(parseDeepgramUtteranceEndMs(undefined)).toBe(1_000);
        expect(parseDeepgramUtteranceEndMs('850')).toBe(1_000);
        expect(parseDeepgramUtteranceEndMs('1500')).toBe(1_500);
        expect(parseDeepgramUtteranceEndMs('9000')).toBe(5_000);
        expect(parseDeepgramEndpointingMs(undefined)).toBe(300);
        expect(parseDeepgramEndpointingMs('400')).toBe(400);
        expect(parseDeepgramEndpointingMs('5')).toBe(300);
    });
});

describe('deepgram transcription languages', () => {
    it('exports a Nova-3 catalog larger than the legacy five-option list', () => {
        expect(DEEPGRAM_TRANSCRIPTION_LANGUAGES.length).toBeGreaterThan(20);
        expect(DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG.length).toBe(
            DEEPGRAM_TRANSCRIPTION_LANGUAGES.length,
        );
    });

    it('maps known labels to Deepgram language codes', () => {
        expect(deepgramLanguageCodeFromLabel('Multilingual (recommended)')).toBe('multi');
        expect(deepgramLanguageCodeFromLabel('Hindi-English mix')).toBe('multi');
        expect(deepgramLanguageCodeFromLabel('English')).toBe('en');
        expect(deepgramLanguageCodeFromLabel('English (India)')).toBe('en-IN');
        expect(deepgramLanguageCodeFromLabel('Hindi')).toBe('hi');
        expect(deepgramLanguageCodeFromLabel('Spanish (Latin America)')).toBe('es-419');
        expect(deepgramLanguageCodeFromLabel('Japanese')).toBe('ja');
    });

    it('groups catalog entries by region without dropping options', () => {
        const grouped = groupDeepgramTranscriptionLanguages();
        const flat = grouped.flatMap((group) => group.options);
        expect(flat.length).toBe(DEEPGRAM_TRANSCRIPTION_LANGUAGES.length);
        expect(grouped[0]?.region).toBe('Recommended');
        expect(grouped[0]?.options).toContain('Multilingual (recommended)');
    });
});
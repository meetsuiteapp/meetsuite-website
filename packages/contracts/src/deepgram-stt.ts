/** Deepgram Nova v1 streaming — shared labels and feature boundaries. */

export type DeepgramTranscriptionLanguageRegion =
    | 'Recommended'
    | 'English'
    | 'South Asia'
    | 'East & Southeast Asia'
    | 'Europe'
    | 'Middle East & Africa'
    | 'Americas';

export interface DeepgramTranscriptionLanguageOption {
    readonly label: string;
    readonly code: string;
    readonly region: DeepgramTranscriptionLanguageRegion;
}

/** Nova-3 multilingual streaming — one primary locale per language (Deepgram docs, Nov 2026). */
export const DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG = [
    { label: 'Multilingual (recommended)', code: 'multi', region: 'Recommended' },
    { label: 'Hindi-English mix', code: 'multi', region: 'Recommended' },
    { label: 'English', code: 'en', region: 'English' },
    { label: 'English (United States)', code: 'en-US', region: 'English' },
    { label: 'English (United Kingdom)', code: 'en-GB', region: 'English' },
    { label: 'English (India)', code: 'en-IN', region: 'English' },
    { label: 'English (Australia)', code: 'en-AU', region: 'English' },
    { label: 'English (Canada)', code: 'en-CA', region: 'English' },
    { label: 'English (New Zealand)', code: 'en-NZ', region: 'English' },
    { label: 'Hindi', code: 'hi', region: 'South Asia' },
    { label: 'Bengali', code: 'bn', region: 'South Asia' },
    { label: 'Gujarati', code: 'gu', region: 'South Asia' },
    { label: 'Kannada', code: 'kn', region: 'South Asia' },
    { label: 'Malayalam', code: 'ml', region: 'South Asia' },
    { label: 'Marathi', code: 'mr', region: 'South Asia' },
    { label: 'Punjabi', code: 'pa-IN', region: 'South Asia' },
    { label: 'Tamil', code: 'ta', region: 'South Asia' },
    { label: 'Telugu', code: 'te', region: 'South Asia' },
    { label: 'Urdu', code: 'ur', region: 'South Asia' },
    { label: 'Chinese (Mandarin, Simplified)', code: 'zh-CN', region: 'East & Southeast Asia' },
    { label: 'Chinese (Cantonese, Traditional)', code: 'zh-HK', region: 'East & Southeast Asia' },
    { label: 'Japanese', code: 'ja', region: 'East & Southeast Asia' },
    { label: 'Korean', code: 'ko', region: 'East & Southeast Asia' },
    { label: 'Indonesian', code: 'id', region: 'East & Southeast Asia' },
    { label: 'Malay', code: 'ms', region: 'East & Southeast Asia' },
    { label: 'Tagalog', code: 'tl', region: 'East & Southeast Asia' },
    { label: 'Thai', code: 'th', region: 'East & Southeast Asia' },
    { label: 'Vietnamese', code: 'vi', region: 'East & Southeast Asia' },
    { label: 'French', code: 'fr', region: 'Europe' },
    { label: 'French (Canada)', code: 'fr-CA', region: 'Americas' },
    { label: 'German', code: 'de', region: 'Europe' },
    { label: 'German (Switzerland)', code: 'de-CH', region: 'Europe' },
    { label: 'Spanish', code: 'es', region: 'Europe' },
    { label: 'Spanish (Latin America)', code: 'es-419', region: 'Americas' },
    { label: 'Portuguese', code: 'pt', region: 'Europe' },
    { label: 'Portuguese (Brazil)', code: 'pt-BR', region: 'Americas' },
    { label: 'Portuguese (Portugal)', code: 'pt-PT', region: 'Europe' },
    { label: 'Italian', code: 'it', region: 'Europe' },
    { label: 'Dutch', code: 'nl', region: 'Europe' },
    { label: 'Flemish', code: 'nl-BE', region: 'Europe' },
    { label: 'Polish', code: 'pl', region: 'Europe' },
    { label: 'Romanian', code: 'ro', region: 'Europe' },
    { label: 'Russian', code: 'ru', region: 'Europe' },
    { label: 'Ukrainian', code: 'uk', region: 'Europe' },
    { label: 'Czech', code: 'cs', region: 'Europe' },
    { label: 'Danish', code: 'da', region: 'Europe' },
    { label: 'Estonian', code: 'et', region: 'Europe' },
    { label: 'Finnish', code: 'fi', region: 'Europe' },
    { label: 'Greek', code: 'el', region: 'Europe' },
    { label: 'Hungarian', code: 'hu', region: 'Europe' },
    { label: 'Latvian', code: 'lv', region: 'Europe' },
    { label: 'Lithuanian', code: 'lt', region: 'Europe' },
    { label: 'Macedonian', code: 'mk', region: 'Europe' },
    { label: 'Norwegian', code: 'no', region: 'Europe' },
    { label: 'Bulgarian', code: 'bg', region: 'Europe' },
    { label: 'Bosnian', code: 'bs', region: 'Europe' },
    { label: 'Catalan', code: 'ca', region: 'Europe' },
    { label: 'Croatian', code: 'hr', region: 'Europe' },
    { label: 'Slovak', code: 'sk', region: 'Europe' },
    { label: 'Slovenian', code: 'sl', region: 'Europe' },
    { label: 'Serbian', code: 'sr', region: 'Europe' },
    { label: 'Swedish', code: 'sv', region: 'Europe' },
    { label: 'Galician', code: 'gl', region: 'Europe' },
    { label: 'Belarusian', code: 'be', region: 'Europe' },
    { label: 'Arabic', code: 'ar', region: 'Middle East & Africa' },
    { label: 'Hebrew', code: 'he', region: 'Middle East & Africa' },
    { label: 'Persian', code: 'fa', region: 'Middle East & Africa' },
    { label: 'Turkish', code: 'tr', region: 'Middle East & Africa' },
    { label: 'Afrikaans', code: 'af', region: 'Middle East & Africa' },
    { label: 'Xhosa', code: 'xh', region: 'Middle East & Africa' },
    { label: 'Zulu', code: 'zu', region: 'Middle East & Africa' },
] as const satisfies readonly DeepgramTranscriptionLanguageOption[];

export type DeepgramTranscriptionLanguage =
    (typeof DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG)[number]['label'];

export const DEEPGRAM_TRANSCRIPTION_LANGUAGES: readonly DeepgramTranscriptionLanguage[] =
    DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG.map((entry) => entry.label);

export const DEFAULT_DEEPGRAM_TRANSCRIPTION_LANGUAGE: DeepgramTranscriptionLanguage =
    'Multilingual (recommended)';

const DEEPGRAM_TRANSCRIPTION_LANGUAGE_CODE_BY_LABEL = new Map<string, string>(
    DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG.map((entry) => [entry.label, entry.code]),
);

/** Maps setup labels to Deepgram `language` query values. */
export function deepgramLanguageCodeFromLabel(label: DeepgramTranscriptionLanguage): string {
    return DEEPGRAM_TRANSCRIPTION_LANGUAGE_CODE_BY_LABEL.get(label) ?? 'multi';
}

const REGION_ORDER: readonly DeepgramTranscriptionLanguageRegion[] = [
    'Recommended',
    'English',
    'South Asia',
    'East & Southeast Asia',
    'Europe',
    'Middle East & Africa',
    'Americas',
];

export interface DeepgramTranscriptionLanguageGroup {
    region: DeepgramTranscriptionLanguageRegion;
    options: readonly DeepgramTranscriptionLanguage[];
}

/** Regions preserved in catalog order for setup dropdown optgroups. */
export function groupDeepgramTranscriptionLanguages(): DeepgramTranscriptionLanguageGroup[] {
    return REGION_ORDER.map((region) => ({
        region,
        options: DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG.filter((entry) => entry.region === region).map(
            (entry) => entry.label,
        ),
    })).filter((group) => group.options.length > 0);
}

/** Features documented as pre-recorded-only or not enabled for MeetSuite live WS. */
export const DEEPGRAM_PRERECORDED_ONLY_FEATURES = [
    'paragraphs',
    'utterances (batch segmentation)',
    'callback',
    'url-based ingest',
    'srt/webvtt export',
] as const;

export const DEEPGRAM_STREAMING_KEEPALIVE_INTERVAL_MS = 4_000;

/** Default gap after the last finalized word before a UtteranceEnd event (Deepgram API: 1000–5000 ms). */
export const DEEPGRAM_UTTERANCE_END_MS = 1_000;

/** Default silence before `speech_final`; lower values react faster with more false end-of-turn signals. */
export const DEEPGRAM_ENDPOINTING_MS = 300;

const DEEPGRAM_UTTERANCE_END_MIN_MS = 1_000;
const DEEPGRAM_UTTERANCE_END_MAX_MS = 5_000;

export function parseDeepgramUtteranceEndMs(value: string | undefined): number {
    if (!value?.trim()) return DEEPGRAM_UTTERANCE_END_MS;
    const n = Number.parseInt(value, 10);
    if (!Number.isFinite(n)) return DEEPGRAM_UTTERANCE_END_MS;
    return Math.min(DEEPGRAM_UTTERANCE_END_MAX_MS, Math.max(DEEPGRAM_UTTERANCE_END_MIN_MS, n));
}

export function parseDeepgramEndpointingMs(value: string | undefined): number {
    if (!value?.trim()) return DEEPGRAM_ENDPOINTING_MS;
    const n = Number.parseInt(value, 10);
    if (!Number.isFinite(n) || n < 10) return DEEPGRAM_ENDPOINTING_MS;
    return n;
}
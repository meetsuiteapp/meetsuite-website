import {
    DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG,
    type DeepgramTranscriptionLanguageRegion,
} from './deepgram-stt';

export type AnswerLanguageRegion = DeepgramTranscriptionLanguageRegion;

export interface AnswerLanguageOption {
    readonly label: string;
    readonly region: AnswerLanguageRegion;
}

/** STT-only labels — not offered as copilot answer languages. */
const ANSWER_LANGUAGE_EXCLUDED_TRANSCRIPTION_LABELS = new Set([
    'Multilingual (recommended)',
    'Hindi-English mix',
]);

/** Legacy/product label for Hindi–English code-switching (distinct from STT “Hindi-English mix”). */
export const ANSWER_LANGUAGE_HINDI_ENGLISH_LABEL = 'Hindi-English' as const;

const TRANSCRIPTION_ANSWER_OPTIONS: readonly AnswerLanguageOption[] =
    DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG.filter(
        (entry) => !ANSWER_LANGUAGE_EXCLUDED_TRANSCRIPTION_LABELS.has(entry.label),
    ).map((entry) => ({ label: entry.label, region: entry.region }));

/** Worldwide answer languages aligned with the transcription catalog plus Hindi-English. */
export const ANSWER_LANGUAGE_CATALOG = [
    { label: ANSWER_LANGUAGE_HINDI_ENGLISH_LABEL, region: 'Recommended' as const },
    ...TRANSCRIPTION_ANSWER_OPTIONS,
] as const satisfies readonly AnswerLanguageOption[];

export type AnswerLanguage = (typeof ANSWER_LANGUAGE_CATALOG)[number]['label'];

export const ANSWER_LANGUAGES: readonly AnswerLanguage[] = ANSWER_LANGUAGE_CATALOG.map(
    (entry) => entry.label,
);

export const DEFAULT_ANSWER_LANGUAGE: AnswerLanguage = 'English';

const ANSWER_LANGUAGE_SET = new Set<string>(ANSWER_LANGUAGES);

/** Accepts catalog labels; legacy saved values remain valid when still in the list. */
export function isAllowedAnswerLanguage(value: string): value is AnswerLanguage {
    return ANSWER_LANGUAGE_SET.has(value);
}

const REGION_ORDER: readonly AnswerLanguageRegion[] = [
    'Recommended',
    'English',
    'South Asia',
    'East & Southeast Asia',
    'Europe',
    'Middle East & Africa',
    'Americas',
];

export interface AnswerLanguageGroup {
    region: AnswerLanguageRegion;
    options: readonly AnswerLanguage[];
}

/** Regions preserved in catalog order for setup dropdown optgroups. */
export function groupAnswerLanguages(): AnswerLanguageGroup[] {
    return REGION_ORDER.map((region) => ({
        region,
        options: ANSWER_LANGUAGE_CATALOG.filter((entry) => entry.region === region).map(
            (entry) => entry.label,
        ),
    })).filter((group) => group.options.length > 0);
}
/** Nova v1 live feature gates — skip unsupported combos with an honest reason. */

export const DEEPGRAM_STT_MODELS = ['nova-3', 'nova-3-meeting'] as const;
export type DeepgramSttModel = (typeof DEEPGRAM_STT_MODELS)[number];
export const DEFAULT_DEEPGRAM_STT_MODEL: DeepgramSttModel = 'nova-3';

export const DEEPGRAM_LOW_CONFIDENCE_THRESHOLD = 0.72;

export type DeepgramStreamingOptionalFeature =
    | 'redact_pii'
    | 'numerals'
    | 'profanity_filter'
    | 'filler_words';

export interface StreamingFeatureDecision {
    applied: boolean;
    reason?: string;
}

export function resolveDeepgramSttModel(
    profileModel: string | undefined,
    envModel: string | undefined,
): DeepgramSttModel {
    const profile = profileModel?.trim() ?? '';
    if ((DEEPGRAM_STT_MODELS as readonly string[]).includes(profile)) {
        return profile as DeepgramSttModel;
    }
    const env = envModel?.trim() ?? '';
    if ((DEEPGRAM_STT_MODELS as readonly string[]).includes(env)) {
        return env as DeepgramSttModel;
    }
    return DEFAULT_DEEPGRAM_STT_MODEL;
}

export function streamingFeatureSupport(
    feature: DeepgramStreamingOptionalFeature,
    languageCode: string,
): StreamingFeatureDecision {
    const lang = languageCode.toLowerCase();
    switch (feature) {
        case 'redact_pii':
            if (lang === 'en' || lang.startsWith('en-')) {
                return { applied: true };
            }
            return {
                applied: false,
                reason: `redact=pii is entity-English only (language=${languageCode})`,
            };
        case 'numerals':
        case 'profanity_filter':
        case 'filler_words':
            return { applied: true };
        default:
            return { applied: false, reason: 'unknown feature' };
    }
}

export function parseDeepgramLowConfidenceThreshold(
    value: string | undefined,
): number {
    if (!value?.trim()) return 0.72;
    const n = Number.parseFloat(value);
    if (!Number.isFinite(n) || n <= 0 || n > 1) return 0.72;
    return n;
}
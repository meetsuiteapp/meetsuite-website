/** Shared API/desktop contract placeholders — expand in Phase 1. */

export const DESKTOP_PROTOCOL = 'businesssuite';

export type {
    CopilotLiveStatus,
    CopilotStatusSource,
    CopilotConnectionState,
    CopilotMeterAvailability,
    CopilotStealthSummary,
    CopilotStealthStatus,
    CopilotSttMeter,
    CopilotCreditsMeter,
    CopilotPlanMeter,
    CopilotBillingUsageMeter,
} from './copilot-status';

export type { CopilotSessionFsmState, CopilotSessionFsmSignals } from './copilot-session-fsm';
export {
    reduceCopilotSessionFsm,
    copilotSessionFsmLabel,
    copilotSessionFsmCssClass,
} from './copilot-session-fsm';

export type {
    AuthSession,
    AuthSessionPhase,
    AuthSessionSource,
    AuthUserSummary,
} from './auth-session';

export {
    DESKTOP_AUTH_CALLBACK_HOST,
    buildDesktopAuthDeepLink,
    parseDesktopAuthCallbackUrl,
} from './desktop-auth';

export type {
    DesktopAuthCallbackQuery,
    DevDesktopSessionTokenPayload,
    ParsedDesktopAuthCallback,
} from './desktop-auth';

export * from './call-artifact';

export type {
    DeepgramTranscriptionLanguage,
    DeepgramTranscriptionLanguageGroup,
    DeepgramTranscriptionLanguageOption,
    DeepgramTranscriptionLanguageRegion,
} from './deepgram-stt';
export {
    DEEPGRAM_TRANSCRIPTION_LANGUAGE_CATALOG,
    DEEPGRAM_TRANSCRIPTION_LANGUAGES,
    DEFAULT_DEEPGRAM_TRANSCRIPTION_LANGUAGE,
    DEEPGRAM_PRERECORDED_ONLY_FEATURES,
    DEEPGRAM_STREAMING_KEEPALIVE_INTERVAL_MS,
    DEEPGRAM_UTTERANCE_END_MS,
    DEEPGRAM_ENDPOINTING_MS,
    parseDeepgramUtteranceEndMs,
    parseDeepgramEndpointingMs,
    deepgramLanguageCodeFromLabel,
    groupDeepgramTranscriptionLanguages,
} from './deepgram-stt';

export type { AnswerLanguage, AnswerLanguageGroup, AnswerLanguageOption, AnswerLanguageRegion } from './answer-languages';
export {
    ANSWER_LANGUAGE_CATALOG,
    ANSWER_LANGUAGE_HINDI_ENGLISH_LABEL,
    ANSWER_LANGUAGES,
    DEFAULT_ANSWER_LANGUAGE,
    groupAnswerLanguages,
    isAllowedAnswerLanguage,
} from './answer-languages';

export type { DeepgramSttModel, DeepgramStreamingOptionalFeature, StreamingFeatureDecision } from './deepgram-streaming-matrix';
export {
    DEEPGRAM_STT_MODELS,
    DEFAULT_DEEPGRAM_STT_MODEL,
    DEEPGRAM_LOW_CONFIDENCE_THRESHOLD,
    resolveDeepgramSttModel,
    streamingFeatureSupport,
    parseDeepgramLowConfidenceThreshold,
} from './deepgram-streaming-matrix';

export {
    DEEPGRAM_LIVE_RECONNECT_MAX_ATTEMPTS,
    DEEPGRAM_LIVE_RECONNECT_BASE_MS,
    DEEPGRAM_LIVE_RECONNECT_MAX_MS,
    DEEPGRAM_LIVE_RECONNECT_AUDIO_BUFFER_MAX,
    isRetriableDeepgramLiveError,
    parseDeepgramReconnectMaxAttempts,
    reconnectBackoffMs,
} from './deepgram-reconnect';

export type {
    RequestyModelKind,
    RequestyModelPreferenceEntry,
    SpeechModeKind,
} from './requesty-models';
export {
    DEFAULT_REQUESTY_MODEL_PREFERENCES,
    OFFERLETTER_REQUESTY_MODEL_SLUGS,
    defaultRequestyPreferenceLabels,
    findRegistryEntryByKind,
    mergeRequestyModelRegistry,
    parseRequestyModelEntry,
    parseRequestyModelsEnv,
    pickerVisibleModels,
    resolveRequestyModelRegistry,
} from './requesty-models';

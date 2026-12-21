import { describe, expect, it } from 'vitest';
import {
    resolveDeepgramSttModel,
    streamingFeatureSupport,
} from './deepgram-streaming-matrix';

describe('deepgram streaming matrix', () => {
    it('resolves stt model from profile then env', () => {
        expect(resolveDeepgramSttModel(undefined, undefined)).toBe('nova-3');
        expect(resolveDeepgramSttModel('nova-3-meeting', undefined)).toBe('nova-3-meeting');
        expect(resolveDeepgramSttModel(undefined, 'nova-3-meeting')).toBe('nova-3-meeting');
        expect(resolveDeepgramSttModel('bogus', 'nova-3-meeting')).toBe('nova-3-meeting');
    });

    it('gates PII redaction to English', () => {
        expect(streamingFeatureSupport('redact_pii', 'en').applied).toBe(true);
        expect(streamingFeatureSupport('redact_pii', 'multi').applied).toBe(false);
        expect(streamingFeatureSupport('numerals', 'multi').applied).toBe(true);
    });
});
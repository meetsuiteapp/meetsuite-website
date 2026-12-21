import { describe, expect, it } from 'vitest';
import {
    DEEPGRAM_LIVE_RECONNECT_MAX_ATTEMPTS,
    isRetriableDeepgramLiveError,
    parseDeepgramReconnectMaxAttempts,
    reconnectBackoffMs,
} from './deepgram-reconnect';

describe('deepgram reconnect helpers', () => {
    it('detects retriable rate and network errors', () => {
        expect(isRetriableDeepgramLiveError('HTTP 429 Too Many Requests')).toBe(true);
        expect(isRetriableDeepgramLiveError({ type: 'Error', message: 'NET-0001' })).toBe(true);
        expect(isRetriableDeepgramLiveError(new Error('WebSocket network error'))).toBe(true);
        expect(isRetriableDeepgramLiveError('invalid credentials')).toBe(false);
    });

    it('parses reconnect max attempts from env', () => {
        expect(parseDeepgramReconnectMaxAttempts(undefined)).toBe(DEEPGRAM_LIVE_RECONNECT_MAX_ATTEMPTS);
        expect(parseDeepgramReconnectMaxAttempts('3')).toBe(3);
        expect(parseDeepgramReconnectMaxAttempts('99')).toBe(DEEPGRAM_LIVE_RECONNECT_MAX_ATTEMPTS);
    });
    it('reads real close-event fields, including non-enumerable properties', () => {
        const event = Object.create({ type: 'close', code: 1006, reason: '' });
        expect(JSON.stringify(event)).toBe('{}');
        expect(isRetriableDeepgramLiveError(event)).toBe(true);
        expect(isRetriableDeepgramLiveError({ type: 'close', code: 1011, reason: 'NET-0001' })).toBe(true);
        expect(isRetriableDeepgramLiveError({ code: 4000, reason: 'WebSocket network error' })).toBe(true);
        expect(isRetriableDeepgramLiveError({ code: 1008, reason: 'Policy violation' })).toBe(false);
        expect(isRetriableDeepgramLiveError({ code: 1000, reason: '' })).toBe(false);
    });

    it('grows backoff with a jitter ceiling', () => {
        expect(reconnectBackoffMs(0)).toBeGreaterThanOrEqual(500);
        expect(reconnectBackoffMs(4)).toBeLessThanOrEqual(8_200);
    });
});

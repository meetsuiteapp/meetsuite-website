import { describe, expect, it } from 'vitest';
import { isPromptCacheUnsupportedError, mapSolveStreamProviderError } from './solve-stream-errors';

describe('mapSolveStreamProviderError', () => {
    it('maps auth failures to 502', () => {
        expect(mapSolveStreamProviderError(new Error('401 Unauthorized')).status).toBe(502);
    });

    it('maps rate limits to 429', () => {
        expect(mapSolveStreamProviderError(new Error('rate limit exceeded')).status).toBe(429);
    });

    it('maps timeouts to 504', () => {
        expect(mapSolveStreamProviderError(new Error('request timed out')).status).toBe(504);
    });
});

describe('isPromptCacheUnsupportedError', () => {
    it('detects Requesty prompt_cache_breakpoint failures', () => {
        expect(
            isPromptCacheUnsupportedError(
                new Error('400 prompt_cache_breakpoint is not supported on this model'),
            ),
        ).toBe(true);
    });
});
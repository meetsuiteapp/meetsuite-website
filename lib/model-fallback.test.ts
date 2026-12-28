import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isModelUnavailableError, withModelFallback } from './model-fallback';

const retired = Object.assign(new Error('404 The requested model "x/y" is no longer available.'), { status: 404 });
beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

describe('withModelFallback', () => {
    it('repeats the call once on the fallback when the model was retired', async () => {
        const call = vi.fn().mockRejectedValueOnce(retired).mockResolvedValue('answer');
        await expect(withModelFallback('x/y', call, 'a/b')).resolves.toBe('answer');
        expect(call.mock.calls).toEqual([['x/y'], ['a/b']]);
    });

    it('never retries other failures, or a retired fallback', async () => {
        const limited = vi.fn().mockRejectedValue(Object.assign(new Error('429 rate limit'), { status: 429 }));
        await expect(withModelFallback('x/y', limited, 'a/b')).rejects.toThrow('429');
        expect(limited).toHaveBeenCalledTimes(1);
        const gone = vi.fn().mockRejectedValue(retired);
        await expect(withModelFallback('a/b', gone, 'a/b')).rejects.toBe(retired);
        expect(gone).toHaveBeenCalledTimes(1);
    });

    it('recognises router wording without a status', () => {
        expect(isModelUnavailableError(new Error('model does not exist'))).toBe(true);
        expect(isModelUnavailableError(new Error('request timed out'))).toBe(false);
    });
});

import { DEFAULT_REQUESTY_MODEL } from './business-solve-prompts';

/** The router answers 404 for a retired or unknown model slug, whatever the request was. */
export function isModelUnavailableError(err: unknown): boolean {
    if (err && typeof err === 'object' && 'status' in err && err.status === 404) return true;
    const message = err instanceof Error ? err.message.toLowerCase() : '';
    return message.includes('model') && /no longer available|not found|does not exist/.test(message);
}

/**
 * Runs a provider call and, only when its model has been retired, repeats it once on the default model.
 * Every other failure (auth, rate limit, timeout, cancellation) is passed through unchanged.
 */
export async function withModelFallback<T>(
    model: string,
    call: (model: string) => Promise<T>,
    fallback: string = DEFAULT_REQUESTY_MODEL,
): Promise<T> {
    try {
        return await call(model);
    } catch (err) {
        if (!isModelUnavailableError(err) || fallback === model) throw err;
        console.error(`[AI] Model ${model} is unavailable; using ${fallback}. Update the model configuration.`);
        return call(fallback);
    }
}

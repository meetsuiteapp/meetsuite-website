/** Map upstream Requesty/OpenAI failures to safe HTTP status + client message. */

export function isPromptCacheUnsupportedError(err: unknown): boolean {
    const lower = (err instanceof Error ? err.message : String(err)).toLowerCase();
    return (
        lower.includes('prompt_cache') ||
        lower.includes('cache_breakpoint') ||
        (lower.includes('cache') && lower.includes('not supported'))
    );
}

export function mapSolveStreamProviderError(err: unknown): { status: number; message: string } {
    const detail = err instanceof Error ? err.message : String(err);
    const lower = detail.toLowerCase();

    if (lower.includes('401') || lower.includes('api key') || lower.includes('invalid api key')) {
        return {
            status: 502,
            message: 'AI proxy rejected the request (check REQUESTY_API_KEY and model slug).',
        };
    }
    if (lower.includes('429') || lower.includes('rate limit')) {
        return { status: 429, message: 'AI service is busy. Please retry in a moment.' };
    }
    if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('etimedout')) {
        return { status: 504, message: 'AI request timed out. Please try again.' };
    }
    if (lower.includes('model') && (lower.includes('not found') || lower.includes('does not exist'))) {
        return { status: 400, message: 'Configured AI model is unavailable. Check model slug.' };
    }

    return { status: 503, message: 'Answer service unavailable. Please try again.' };
}
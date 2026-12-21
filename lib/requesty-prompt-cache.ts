import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

type CacheableTextPart = {
    type: 'text';
    text: string;
    cache_control?: { type: 'ephemeral' };
};

/** Anthropic slugs on Requesty accept cache_control ephemeral breakpoints (OfferLetter pattern). */
export function modelSupportsEphemeralPromptCache(modelId: string): boolean {
    return modelId.trim().toLowerCase().startsWith('anthropic/');
}

// A named, structurally compatible part preserves Requesty's extension without
// contextually checking its extra field against the OpenAI SDK's text literal.
function cachedText(text: string): CacheableTextPart {
    return { type: 'text', text, cache_control: { type: 'ephemeral' } };
}

/**
 * Stable system + meeting context blocks get ephemeral cache breakpoints on Anthropic only.
 * OpenAI and other providers use plain string content (prefix caching via combined system).
 */
export function buildCachedSolveMessages(
    modelId: string,
    systemText: string,
    userText: string,
    options?: { disableCache?: boolean },
): ChatCompletionMessageParam[] {
    const useCache = !options?.disableCache && modelSupportsEphemeralPromptCache(modelId);

    const systemMessage: ChatCompletionMessageParam = useCache
        ? {
              role: 'system',
              content: [cachedText(systemText)],
          }
        : { role: 'system', content: systemText };

    const contextSplit = '\n\nCaller / prospect question';
    if (useCache && userText.startsWith('Context:\n') && userText.includes(contextSplit)) {
        const splitIdx = userText.indexOf(contextSplit);
        const contextBlock = userText.slice(0, splitIdx);
        const dynamicBlock = userText.slice(splitIdx + 2);
        return [
            systemMessage,
            {
                role: 'user',
                content: [cachedText(contextBlock), { type: 'text', text: dynamicBlock }],
            },
        ];
    }

    return [systemMessage, { role: 'user', content: userText }];
}
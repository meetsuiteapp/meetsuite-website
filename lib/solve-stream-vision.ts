import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

const MAX_IMAGE_BASE64_CHARS = 2_800_000;

export function buildVisionUserMessages(
    question: string,
    context: string,
    imageBase64: string,
    mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg',
): ChatCompletionMessageParam[] {
    const trimmedQuestion = question.trim();
    const trimmedContext = context.trim();
    const normalizedB64 = imageBase64.replace(/\s+/g, '');

    if (!normalizedB64 || normalizedB64.length > MAX_IMAGE_BASE64_CHARS) {
        throw new Error('Screenshot image payload is invalid or too large');
    }

    const textBlock = trimmedContext
        ? `${trimmedContext}\n\nQuestion:\n${trimmedQuestion}`
        : trimmedQuestion;

    const dataUrl = `data:${mimeType};base64,${normalizedB64}`;

    return [
        {
            role: 'user',
            content: [
                { type: 'text', text: textBlock },
                {
                    type: 'image_url',
                    image_url: { url: dataUrl, detail: 'low' },
                },
            ],
        },
    ];
}

/** Synced from OfferLetter REQUESTY_MODELS.visionCoding */
export const DEFAULT_VISION_MODEL = 'openai-responses/gpt-5.2-codex';
/** Synced from OfferLetter REQUESTY_MODELS.visionCodingFallback */
export const DEFAULT_VISION_FALLBACK_MODEL = 'anthropic/claude-opus-4-7';

export function resolveVisionModel(explicitModel: string | undefined): string {
    const fromEnv = process.env.REQUESTY_VISION_MODEL?.trim();
    if (fromEnv) return fromEnv;
    if (explicitModel?.trim()) return explicitModel.trim();
    return DEFAULT_VISION_MODEL;
}

export function resolveVisionFallbackModel(): string {
    return process.env.REQUESTY_VISION_FALLBACK_MODEL?.trim() || DEFAULT_VISION_FALLBACK_MODEL;
}
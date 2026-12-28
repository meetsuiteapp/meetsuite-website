import { OFFERLETTER_REQUESTY_MODEL_SLUGS } from '@business-suite/contracts';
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

/** Screen capture primary: must accept images through the router's chat API. */
export const DEFAULT_VISION_MODEL = OFFERLETTER_REQUESTY_MODEL_SLUGS.visionCoding;
/** From a different provider, so one outage cannot take both down. */
export const DEFAULT_VISION_FALLBACK_MODEL = OFFERLETTER_REQUESTY_MODEL_SLUGS.visionCodingFallback;

export function resolveVisionModel(explicitModel: string | undefined): string {
    const fromEnv = process.env.REQUESTY_VISION_MODEL?.trim();
    if (fromEnv) return fromEnv;
    if (explicitModel?.trim()) return explicitModel.trim();
    return DEFAULT_VISION_MODEL;
}

export function resolveVisionFallbackModel(): string {
    return process.env.REQUESTY_VISION_FALLBACK_MODEL?.trim() || DEFAULT_VISION_FALLBACK_MODEL;
}
import { describe, expect, it } from 'vitest';
import {
    buildVisionUserMessages,
    resolveVisionFallbackModel,
    resolveVisionModel,
} from './solve-stream-vision';

describe('buildVisionUserMessages', () => {
    it('includes multimodal content with context', () => {
        const messages = buildVisionUserMessages('What is on screen?', 'Profile: ACME', 'QUJD');
        expect(messages).toHaveLength(1);
        const content = messages[0]?.content;
        expect(Array.isArray(content)).toBe(true);
        const parts = content as Array<{ type: string; text?: string }>;
        expect(parts[0]?.type).toBe('text');
        expect(parts[0]?.text).toContain('ACME');
        expect(parts[1]?.type).toBe('image_url');
    });

    it('rejects oversized base64', () => {
        const huge = 'x'.repeat(3_000_000);
        expect(() => buildVisionUserMessages('q', '', huge)).toThrow(/too large/i);
    });
});

describe('resolveVisionModel', () => {
    it('prefers REQUESTY_VISION_MODEL', () => {
        const prev = process.env.REQUESTY_VISION_MODEL;
        process.env.REQUESTY_VISION_MODEL = 'vision-model-x';
        expect(resolveVisionModel('other')).toBe('vision-model-x');
        if (prev === undefined) delete process.env.REQUESTY_VISION_MODEL;
        else process.env.REQUESTY_VISION_MODEL = prev;
    });

    it('defaults vision fallback to OfferLetter opus slug', () => {
        const prev = process.env.REQUESTY_VISION_FALLBACK_MODEL;
        delete process.env.REQUESTY_VISION_FALLBACK_MODEL;
        expect(resolveVisionFallbackModel()).toBe('anthropic/claude-opus-4-7');
        if (prev === undefined) delete process.env.REQUESTY_VISION_FALLBACK_MODEL;
        else process.env.REQUESTY_VISION_FALLBACK_MODEL = prev;
    });

    it('defaults to OfferLetter visionCoding when unset', () => {
        const prev = process.env.REQUESTY_VISION_MODEL;
        delete process.env.REQUESTY_VISION_MODEL;
        expect(resolveVisionModel(undefined)).toBe('openai-responses/gpt-5.2-codex');
        if (prev === undefined) delete process.env.REQUESTY_VISION_MODEL;
        else process.env.REQUESTY_VISION_MODEL = prev;
    });
});
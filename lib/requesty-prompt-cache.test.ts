import { describe, expect, it } from 'vitest';
import {
    buildCachedSolveMessages,
    modelSupportsEphemeralPromptCache,
} from './requesty-prompt-cache';

describe('modelSupportsEphemeralPromptCache', () => {
    it('enables cache only for anthropic router slugs', () => {
        expect(modelSupportsEphemeralPromptCache('anthropic/claude-sonnet-4-6')).toBe(true);
        expect(modelSupportsEphemeralPromptCache('openai/gpt-5.4-mini')).toBe(false);
        expect(modelSupportsEphemeralPromptCache('openai-responses/gpt-5.2-codex')).toBe(false);
    });
});

describe('buildCachedSolveMessages', () => {
    const userText =
        'Context:\nClient: Acme\n\nCaller / prospect question (from live transcript):\nWhat is the timeline?';

    it('adds ephemeral cache breakpoints on anthropic models', () => {
        const messages = buildCachedSolveMessages('anthropic/claude-sonnet-4-6', 'System rules', userText);
        expect(messages).toHaveLength(2);
        const system = messages[0];
        expect(system.role).toBe('system');
        expect(Array.isArray(system.content)).toBe(true);
        const systemPart = (system.content as { cache_control?: { type: string } }[])[0];
        expect(systemPart.cache_control?.type).toBe('ephemeral');

        const user = messages[1];
        expect(Array.isArray(user.content)).toBe(true);
        const contextPart = (user.content as { cache_control?: { type: string }; text: string }[])[0];
        expect(contextPart.text).toContain('Context:');
        expect(contextPart.cache_control?.type).toBe('ephemeral');
        const questionPart = (user.content as { text: string }[])[1];
        expect(questionPart.text).toContain('timeline');
    });

    it('uses plain strings for openai models (no cache_control)', () => {
        const messages = buildCachedSolveMessages('openai/gpt-5.4-mini', 'System rules', userText);
        expect(messages[0].content).toBe('System rules');
        expect(messages[1].content).toBe(userText);
        expect(JSON.stringify(messages)).not.toContain('cache_control');
    });

    it('honors disableCache even on anthropic', () => {
        const messages = buildCachedSolveMessages(
            'anthropic/claude-sonnet-4-6',
            'System rules',
            userText,
            { disableCache: true },
        );
        expect(JSON.stringify(messages)).not.toContain('cache_control');
        expect(messages[1].content).toBe(userText);
    });
});
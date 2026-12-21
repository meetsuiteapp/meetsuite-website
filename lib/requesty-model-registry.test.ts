import { afterEach, expect, it, describe, vi } from 'vitest';
import {
    mergeRequestyModelRegistry,
    parseRequestyModelsEnv,
    pickerVisibleModels,
} from '@business-suite/contracts';
import {
    resolveTextModel,
    resolveTextModelForMode,
    resolveSpeechModeModel,
} from './model-preference';
import {
    loadRequestyModelRegistry,
    loadRequestyPickerModels,
    isKnownRequestyPreference,
    MEETSUITE_CURATED_DEFAULTS,
} from './requesty-model-registry';

afterEach(() => {
    vi.unstubAllEnvs();
});

describe('mergeRequestyModelRegistry', () => {
    it('merges env overrides by label without dropping curated rows', () => {
        const merged = mergeRequestyModelRegistry(
            MEETSUITE_CURATED_DEFAULTS,
            JSON.stringify([{ label: 'Fast', model: 'openai/gpt-5.4-nano' }]),
        );
        expect(merged.find((e) => e.label === 'Fast')?.model).toBe('openai/gpt-5.4-nano');
        expect(merged.find((e) => e.kind === 'glance')?.model).toBe('openai/gpt-5.4-mini');
    });

    it('appends unknown env labels', () => {
        const merged = mergeRequestyModelRegistry(
            MEETSUITE_CURATED_DEFAULTS,
            JSON.stringify([{ label: 'Economy', model: 'openai/gpt-4.1-mini', kind: 'custom' }]),
        );
        expect(merged.some((e) => e.label === 'Economy')).toBe(true);
    });
});

describe('loadRequestyModelRegistry', () => {
    it('hides reasoning-kind entries from the user picker', () => {
        const merged = mergeRequestyModelRegistry(
            MEETSUITE_CURATED_DEFAULTS,
            JSON.stringify([{ label: 'Deep reasoning', kind: 'reasoning', model: 'openai/o1', picker: true }]),
        );
        const labels = pickerVisibleModels(merged).map((e) => e.label);
        expect(labels).not.toContain('Deep reasoning');
    });

    it('loads curated defaults when REQUESTY_MODELS is unset', () => {
        const registry = loadRequestyModelRegistry();
        expect(registry.find((e) => e.kind === 'glance')?.model).toBe('openai/gpt-5.4-mini');
        expect(loadRequestyPickerModels().map((e) => e.label)).toEqual([
            'Automatic (recommended)',
            'GPT-5.2 Codex',
            'Claude Opus 4.7',
            'Claude Sonnet 4.6',
            'GPT-5.4',
            'GPT-5.4 Mini',
            'Fast',
        ]);
        expect(isKnownRequestyPreference('Fast')).toBe(true);
        expect(isKnownRequestyPreference('MeetSuite · Glance')).toBe(false);
    });

    it('resolves custom registry entries', () => {
        vi.stubEnv(
            'REQUESTY_MODELS',
            JSON.stringify([{ label: 'Economy', model: 'openai/gpt-4.1-mini', kind: 'custom' }]),
        );
        expect(resolveTextModel('Economy')).toBe('openai/gpt-4.1-mini');
        expect(isKnownRequestyPreference('Economy')).toBe(true);
    });
});

describe('resolveTextModelForMode', () => {
    it('routes Automatic preference by speech mode', () => {
        expect(resolveTextModelForMode('Automatic (recommended)', 'glance')).toBe(
            'openai/gpt-5.4-mini',
        );
        expect(resolveTextModelForMode('Automatic (recommended)', 'speak')).toBe(
            'anthropic/claude-sonnet-4-6',
        );
        expect(resolveTextModelForMode('Automatic (recommended)', 'explain')).toBe(
            'openai/gpt-5.4',
        );
    });

    it('prefers REQUESTY_*_MODEL env over registry', () => {
        vi.stubEnv('REQUESTY_GLANCE_MODEL', 'openai/gpt-5.4-nano');
        expect(resolveSpeechModeModel('glance')).toBe('openai/gpt-5.4-nano');
    });

    it('uses fast model for Fast preference across modes', () => {
        expect(resolveTextModelForMode('Fast', 'glance')).toBe('openai/gpt-5.4-mini');
    });
});

describe('parseRequestyModelsEnv', () => {
    it('accepts glance/speak/explain kinds', () => {
        const rows = parseRequestyModelsEnv(
            JSON.stringify([{ label: 'X', kind: 'glance', model: 'anthropic/claude-sonnet-4-6' }]),
        );
        expect(rows?.[0]?.kind).toBe('glance');
    });
});
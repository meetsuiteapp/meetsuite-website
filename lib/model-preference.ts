import type { RequestyModelKind, SpeechModeKind } from '@business-suite/contracts';
import { findRegistryEntryByKind } from '@business-suite/contracts';
import { DEFAULT_REQUESTY_MODEL } from './business-solve-prompts';
import { loadRequestyModelRegistry } from './requesty-model-registry';

const SPEECH_MODE_ENV: Record<SpeechModeKind, string> = {
    glance: 'REQUESTY_GLANCE_MODEL',
    speak: 'REQUESTY_SPEAK_MODEL',
    explain: 'REQUESTY_EXPLAIN_MODEL',
};

function envSpeechModeModel(mode: SpeechModeKind): string | undefined {
    const key = SPEECH_MODE_ENV[mode];
    return process.env[key]?.trim() || undefined;
}

function resolveKindToSlug(kind: RequestyModelKind | undefined): string {
    if (kind === 'fast') {
        const entry = findRegistryEntryByKind(loadRequestyModelRegistry(), 'fast');
        return (
            process.env.REQUESTY_FAST_MODEL?.trim() ||
            entry?.model ||
            DEFAULT_REQUESTY_MODEL
        );
    }
    return process.env.REQUESTY_DEFAULT_MODEL?.trim() || DEFAULT_REQUESTY_MODEL;
}

export function resolveSpeechModeModel(mode: SpeechModeKind): string {
    const fromEnv = envSpeechModeModel(mode);
    if (fromEnv) return fromEnv;
    const registry = loadRequestyModelRegistry();
    const routed = findRegistryEntryByKind(registry, mode)?.model;
    if (routed) return routed;
    return resolveKindToSlug('default');
}

function resolvePreferenceEntry(preference: unknown): string | undefined {
    if (typeof preference !== 'string') return undefined;
    const registry = loadRequestyModelRegistry();
    const entry = registry.find((e) => e.label === preference);
    if (!entry) return undefined;
    if (entry.model) return entry.model;
    if (entry.kind === 'fast') {
        return resolveKindToSlug(entry.kind);
    }
    if (entry.kind === 'reasoning') {
        throw new Error('Unsupported model preference');
    }
    return undefined;
}

/** Resolve Requesty slug for solve-stream / call flows using speech mode when preference is automatic. */
export function resolveTextModelForMode(
    preference: unknown,
    mode: SpeechModeKind,
): string {
    const explicit = resolvePreferenceEntry(preference);
    if (explicit) return explicit;

    if (
        preference === undefined ||
        preference === 'Automatic (recommended)'
    ) {
        return resolveSpeechModeModel(mode);
    }
    if (preference === 'Fast') {
        return resolveKindToSlug('fast');
    }
    throw new Error('Unsupported model preference');
}

export function resolveTextModel(preference: unknown): string {
    return resolveTextModelForMode(preference, 'speak');
}

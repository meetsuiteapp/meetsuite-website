/** Requesty model registry — curated defaults with optional `REQUESTY_MODELS` JSON merge (env wins). */

/**
 * Requesty slugs, originally aligned with OfferLetter Website/lib/ai-model-routing.ts.
 * `visionCoding` differs on purpose: the router retired openai-responses/gpt-5.2-codex (404, December 2026).
 */
export const OFFERLETTER_REQUESTY_MODEL_SLUGS = {
    visionCoding: 'openai/gpt-5.4',
    visionCodingFallback: 'anthropic/claude-opus-4-7',
    technicalQa: 'anthropic/claude-sonnet-4-6',
    behavioral: 'openai/gpt-5.4',
    followUp: 'openai/gpt-5.4-mini',
    fallback: 'anthropic/claude-sonnet-4-6',
    summarize: 'openai/gpt-5.4-nano',
} as const;

export type RequestyModelKind =
    | 'default'
    | 'fast'
    | 'reasoning'
    | 'custom'
    | 'glance'
    | 'speak'
    | 'explain';

export type SpeechModeKind = 'glance' | 'speak' | 'explain';

export interface RequestyModelPreferenceEntry {
    label: string;
    /** Router model slug; empty when kind maps to env-backed defaults. */
    model?: string;
    kind?: RequestyModelKind;
    supportsCaching?: boolean;
    notes?: string;
    /** When false, hidden from setup model picker (`GET /api/ai/models`). */
    picker?: boolean;
}

/** Fallback registry when env/JSON unavailable — labels mirror MeetSuite curated JSON picker rows. */
export const DEFAULT_REQUESTY_MODEL_PREFERENCES: readonly RequestyModelPreferenceEntry[] = [
    { label: 'Automatic (recommended)', kind: 'default', supportsCaching: true, picker: true },
    // Retired. Kept out of the picker so installed apps that still send this label get a working model.
    {
        label: 'GPT-5.2 Codex',
        kind: 'custom',
        model: OFFERLETTER_REQUESTY_MODEL_SLUGS.visionCoding,
        supportsCaching: true,
        picker: false,
    },
    {
        label: 'Claude Opus 4.7',
        kind: 'custom',
        model: OFFERLETTER_REQUESTY_MODEL_SLUGS.visionCodingFallback,
        supportsCaching: true,
        picker: true,
    },
    {
        label: 'Claude Sonnet 4.6',
        kind: 'custom',
        model: OFFERLETTER_REQUESTY_MODEL_SLUGS.technicalQa,
        supportsCaching: true,
        picker: true,
    },
    {
        label: 'GPT-5.4',
        kind: 'custom',
        model: OFFERLETTER_REQUESTY_MODEL_SLUGS.behavioral,
        supportsCaching: true,
        picker: true,
    },
    {
        label: 'GPT-5.4 Mini',
        kind: 'custom',
        model: OFFERLETTER_REQUESTY_MODEL_SLUGS.followUp,
        supportsCaching: true,
        picker: true,
    },
    {
        label: 'Fast',
        kind: 'fast',
        model: OFFERLETTER_REQUESTY_MODEL_SLUGS.followUp,
        supportsCaching: true,
        picker: true,
    },
] as const;

const REQUESTY_MODEL_KINDS: readonly RequestyModelKind[] = [
    'default',
    'fast',
    'reasoning',
    'custom',
    'glance',
    'speak',
    'explain',
];

export function defaultRequestyPreferenceLabels(): string[] {
    return pickerVisibleModels(DEFAULT_REQUESTY_MODEL_PREFERENCES).map((e) => e.label);
}

export function parseRequestyModelEntry(row: Record<string, unknown>): RequestyModelPreferenceEntry {
    if (typeof row.label !== 'string' || !row.label.trim()) {
        throw new Error('REQUESTY_MODELS entry missing label');
    }
    const model = typeof row.model === 'string' ? row.model.trim() : undefined;
    const kind = row.kind;
    if (kind !== undefined && !REQUESTY_MODEL_KINDS.includes(kind as RequestyModelKind)) {
        throw new Error(`Invalid REQUESTY_MODELS kind for ${row.label}`);
    }
    if (!model && kind === 'custom') {
        throw new Error(`REQUESTY_MODELS custom entry "${row.label}" requires model`);
    }
    const supportsCaching =
        typeof row.supportsCaching === 'boolean' ? row.supportsCaching : undefined;
    const notes = typeof row.notes === 'string' ? row.notes : undefined;
    const picker = typeof row.picker === 'boolean' ? row.picker : undefined;
    return {
        label: row.label.trim(),
        model: model || undefined,
        kind: kind as RequestyModelKind | undefined,
        supportsCaching,
        notes,
        picker,
    };
}

export function parseRequestyModelsEnv(
    raw: string | undefined,
): RequestyModelPreferenceEntry[] | null {
    const trimmed = raw?.trim();
    if (!trimmed) return null;
    let parsed: unknown;
    try {
        parsed = JSON.parse(trimmed) as unknown;
    } catch {
        throw new Error('REQUESTY_MODELS must be valid JSON');
    }
    if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('REQUESTY_MODELS must be a non-empty JSON array');
    }
    const entries: RequestyModelPreferenceEntry[] = [];
    for (const item of parsed) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
            throw new Error('REQUESTY_MODELS entries must be objects');
        }
        entries.push(parseRequestyModelEntry(item as Record<string, unknown>));
    }
    return entries;
}

/** Merge env overrides onto defaults; matching `label` rows are replaced field-wise (env wins). */
export function mergeRequestyModelRegistry(
    base: readonly RequestyModelPreferenceEntry[],
    envRaw: string | undefined,
): readonly RequestyModelPreferenceEntry[] {
    let envEntries: RequestyModelPreferenceEntry[] | null = null;
    try {
        envEntries = parseRequestyModelsEnv(envRaw);
    } catch {
        return base;
    }
    if (!envEntries) return base;

    const map = new Map<string, RequestyModelPreferenceEntry>();
    for (const row of base) {
        map.set(row.label, { ...row });
    }
    for (const row of envEntries) {
        const prev = map.get(row.label);
        map.set(row.label, prev ? { ...prev, ...row, label: row.label } : { ...row });
    }
    return [...map.values()];
}

export function resolveRequestyModelRegistry(
    envRaw: string | undefined,
    defaults: readonly RequestyModelPreferenceEntry[] = DEFAULT_REQUESTY_MODEL_PREFERENCES,
): readonly RequestyModelPreferenceEntry[] {
    return mergeRequestyModelRegistry(defaults, envRaw);
}

export function findRegistryEntryByKind(
    registry: readonly RequestyModelPreferenceEntry[],
    kind: RequestyModelKind,
): RequestyModelPreferenceEntry | undefined {
    return registry.find((e) => e.kind === kind);
}

export function pickerVisibleModels(
    registry: readonly RequestyModelPreferenceEntry[],
): RequestyModelPreferenceEntry[] {
    return registry.filter((e) => e.picker !== false && e.kind !== 'reasoning');
}
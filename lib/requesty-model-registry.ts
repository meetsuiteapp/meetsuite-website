import {
    DEFAULT_REQUESTY_MODEL_PREFERENCES,
    type RequestyModelPreferenceEntry,
    mergeRequestyModelRegistry,
    pickerVisibleModels,
} from '@business-suite/contracts';
import curatedDefaults from '@/config/requesty-models.defaults.json';

const MEETSUITE_CURATED_DEFAULTS = curatedDefaults as RequestyModelPreferenceEntry[];

export function loadRequestyModelRegistry(): readonly RequestyModelPreferenceEntry[] {
    return mergeRequestyModelRegistry(MEETSUITE_CURATED_DEFAULTS, process.env.REQUESTY_MODELS);
}

export function loadRequestyPickerModels(): readonly RequestyModelPreferenceEntry[] {
    return pickerVisibleModels(loadRequestyModelRegistry());
}

export function listRequestyPreferenceLabels(): string[] {
    return loadRequestyPickerModels().map((e) => e.label);
}

export function isKnownRequestyPreference(preference: unknown): boolean {
    if (typeof preference !== 'string') return false;
    return loadRequestyPickerModels().some((e) => e.label === preference);
}

export { DEFAULT_REQUESTY_MODEL_PREFERENCES, MEETSUITE_CURATED_DEFAULTS };
export type { RequestyModelPreferenceEntry };
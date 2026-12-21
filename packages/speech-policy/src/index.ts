/** Product plan §J — Glance/Speak/Explain word caps (enforced server-side in Phase 1). */

export const GLANCE_MAX_WORDS = 20;
export const SPEAK_MAX_WORDS = 40;
export const EXPLAIN_MAX_WORDS = 70;

export type SpeechMode = 'glance' | 'speak' | 'explain';

export const DEFAULT_BLOCKLIST = [
  'Certainly',
  'Absolutely',
  'Great question',
  "It's important to note",
  'In conclusion',
  'delve',
  'leverage',
  'robust',
  'comprehensive',
  'I hope this helps',
  'feel free to',
] as const;

export function maxWordsForMode(mode: SpeechMode): number {
  switch (mode) {
    case 'glance':
      return GLANCE_MAX_WORDS;
    case 'speak':
      return SPEAK_MAX_WORDS;
    case 'explain':
      return EXPLAIN_MAX_WORDS;
    default:
      return GLANCE_MAX_WORDS;
  }
}

/** Trim to the first N whitespace-delimited words. */
export function clampWordCount(text: string, maxWords: number): string {
  const trimmed = text.trim();
  if (!trimmed || maxWords <= 0) return '';
  const words = trimmed.split(/\s+/);
  if (words.length <= maxWords) return trimmed;
  return words.slice(0, maxWords).join(' ');
}

/** Remove blocklisted opener phrases (case-insensitive at sentence start). */
export function stripBlocklistPhrases(
  text: string,
  blocklist: readonly string[] = DEFAULT_BLOCKLIST,
): string {
  let out = text.trim();
  if (!out) return out;
  for (const phrase of blocklist) {
    const pattern = new RegExp(`^${escapeRegExp(phrase)}[\\s,.:!?-]*`, 'i');
    out = out.replace(pattern, '').trim();
  }
  return out;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Full §J pass for a completed or partial suggestion string. */
export function enforceSpeechPolicy(
  text: string,
  mode: SpeechMode,
  blocklist: readonly string[] = DEFAULT_BLOCKLIST,
): string {
  const stripped = stripBlocklistPhrases(text, blocklist);
  return clampWordCount(stripped, maxWordsForMode(mode));
}

const LOW_CONFIDENCE_CLARIFY_MAX_WORDS = 15;

/** Product plan §J — short clarifying line when STT confidence is below threshold. */
export function buildLowConfidenceClarifyingGlance(transcript: string): string {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  if (!words.length) {
    return 'Could you repeat that more clearly?';
  }
  const snippet = words.slice(0, 5).join(' ');
  const question = `Did you mean "${snippet}"?`;
  return clampWordCount(question, LOW_CONFIDENCE_CLARIFY_MAX_WORDS);
}
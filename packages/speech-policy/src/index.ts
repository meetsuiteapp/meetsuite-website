/** Product plan §J — Glance/Speak/Explain word targets (enforced server-side). Answers always end on a whole sentence. */

export const GLANCE_MAX_WORDS = 20;
export const SPEAK_MAX_WORDS = 40;
export const EXPLAIN_MAX_WORDS = 70;

export type SpeechMode = 'glance' | 'speak' | 'explain';

/** Filler openers removed from the start of an answer. Only whole phrases whose removal leaves a sensible sentence. */
export const DEFAULT_BLOCKLIST = [
  'Certainly',
  'Absolutely',
  'Great question',
  "It's important to note that",
  "It's important to note",
  'In conclusion',
  'I hope this helps',
  'Feel free to',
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

/** Punctuation that may follow a removed opener, including the dash in "Great question — ...". */
const OPENER_TAIL = '[\\s,.:;!?\\u2010-\\u2015-]*';
const ONLY_OPENER_TAIL = new RegExp(`^${OPENER_TAIL}$`, 'u');

/** Remove filler openers (case-insensitive, whole phrase, start of text) and re-capitalise what follows. */
export function stripBlocklistPhrases(
  text: string,
  blocklist: readonly string[] = DEFAULT_BLOCKLIST,
): string {
  const original = text.trim();
  let out = original;
  for (const phrase of blocklist) {
    const pattern = new RegExp(`^${openerPattern(phrase)}(?![\\p{L}\\p{N}'\u2019])${OPENER_TAIL}`, 'iu');
    out = out.replace(pattern, '');
  }
  if (!out || out === original) return original;
  return out[0].toLocaleUpperCase('en') + out.slice(1);
}

function openerPattern(phrase: string): string {
  return phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['\u2019]/g, "['\u2019]");
}

/** True while the text so far is only the beginning of a filler opener, or an opener with nothing after it yet. */
function mayStillBeOpener(text: string, blocklist: readonly string[]): boolean {
  const start = text.trimStart().toLowerCase().replaceAll('\u2019', "'");
  return blocklist.some((entry) => {
    const phrase = entry.toLowerCase();
    return phrase.startsWith(start) || (start.startsWith(phrase) && ONLY_OPENER_TAIL.test(start.slice(phrase.length)));
  });
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Latin sentence enders need following whitespace ("$4.5M" is not an end); CJK and Indic enders do not. */
const SENTENCE_END = /(?:[.!?\u2026]+["')\]\u201d\u2019]*(?=\s)|[\u3002\uff01\uff1f\u0964\u061f]+["')\]\u201d\u2019\u300d]*)/gu;
const ABBREVIATION = /(?:^|[\s(])(?:mr|mrs|ms|dr|prof|st|vs|approx|e\.g|i\.e|[a-z]\.[a-z]|[a-z])\.$/i;

function sentenceEnds(text: string): number[] {
  const ends: number[] = [];
  for (const match of `${text} `.matchAll(SENTENCE_END)) {
    const end = match.index + match[0].length;
    if (!ABBREVIATION.test(text.slice(0, end))) ends.push(end);
  }
  return ends;
}

/** Drop an unfinished last sentence. With no finished sentence at all, end on a whole word and mark it as cut. */
export function trimToCompleteSentence(text: string): string {
  const trimmed = text.trim();
  const end = sentenceEnds(trimmed).at(-1);
  if (end !== undefined) return trimmed.slice(0, end);
  const words = trimmed.split(/\s+/);
  return words.length > 1 ? `${words.slice(0, -1).join(' ').replace(/[\s,;:\u2010-\u2015-]+$/u, '')}\u2026` : trimmed;
}

/** A runaway sentence is stopped at this multiple of the mode's word target. */
const HARD_LIMIT_FACTOR = 2;

/**
 * End an answer that reached its word target: finish the current sentence, never cut inside it.
 * Returns null while the sentence is still being written.
 */
function endAtWordTarget(text: string, maxWords: number): string | null {
  const words = countWords(text);
  if (words < maxWords) return null;
  // The last end needs a following character to be certain while streaming ("$4." may become "$4.5M").
  const end = sentenceEnds(text).find((index) => index < text.length && countWords(text.slice(0, index)) >= maxWords);
  if (end !== undefined) return text.slice(0, end).trim();
  return words > maxWords * HARD_LIMIT_FACTOR ? trimToCompleteSentence(text) : null;
}

/** Full §J pass for a completed suggestion string. */
export function enforceSpeechPolicy(
  text: string,
  mode: SpeechMode,
  blocklist: readonly string[] = DEFAULT_BLOCKLIST,
): string {
  const stripped = stripBlocklistPhrases(text, blocklist);
  return endAtWordTarget(stripped, maxWordsForMode(mode)) ?? stripped;
}

export interface AnswerUpdate {
  content: string;
  /** True when `content` replaces everything shown so far instead of extending it. */
  replace: boolean;
}

/**
 * Applies the speech policy while an answer streams. Openers are held back instead of shown and removed later, and the
 * answer ends with the sentence that reaches the word target, so visible text does not jump.
 */
export class AnswerPolicyStream {
  private raw = '';
  private shown = '';
  private started = false;
  private ended = false;
  private readonly maxWords: number;
  private readonly blocklist: readonly string[];

  constructor(mode: SpeechMode, blocklist: readonly string[] = DEFAULT_BLOCKLIST) {
    this.blocklist = blocklist;
    this.maxWords = maxWordsForMode(mode);
  }

  /** The answer is complete; the provider stream can be cancelled. */
  get done(): boolean {
    return this.ended;
  }

  push(delta: string): AnswerUpdate | null {
    if (this.ended || !delta) return null;
    this.raw += delta;
    if (!this.started) {
      if (mayStillBeOpener(this.raw, this.blocklist)) return null;
      this.started = true;
      // Keep a trailing space: the next delta usually starts a new word.
      const trailing = /\s*$/.exec(this.raw)![0];
      this.raw = stripBlocklistPhrases(this.raw, this.blocklist) + trailing;
    }
    const final = endAtWordTarget(this.raw, this.maxWords);
    if (final !== null) this.ended = true;
    return this.show(final ?? this.raw);
  }

  /** Call when the provider stream ends. `truncated`: the provider stopped at its token limit. */
  finish(truncated = false): AnswerUpdate | null {
    if (this.ended) return null;
    this.ended = true;
    const text = this.started ? this.raw.trim() : stripBlocklistPhrases(this.raw, this.blocklist);
    return this.show(truncated ? trimToCompleteSentence(text) : text);
  }

  private show(next: string): AnswerUpdate | null {
    const previous = this.shown;
    if (next.trimEnd() === previous.trimEnd()) return null;
    this.shown = next;
    return next.startsWith(previous)
      ? { content: next.slice(previous.length), replace: false }
      : { content: next, replace: true };
  }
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
const PRICE_PATTERN = /\$[\d,]+(?:\.\d{2})?|\b\d{1,3}(?:,\d{3})+(?:\.\d{2})?\s*(?:USD|usd)?/g;
const DATE_PATTERN =
    /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,\s*\d{4})?|\b\d{4}-\d{2}-\d{2}\b/gi;
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

const MAX_PINS = 8;
const SNIPPET_LEN = 140;

function uniqueNonEmpty(values: string[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const value of values) {
        const trimmed = value.trim();
        if (!trimmed || seen.has(trimmed.toLowerCase())) continue;
        seen.add(trimmed.toLowerCase());
        out.push(trimmed);
        if (out.length >= MAX_PINS) break;
    }
    return out;
}

function sentencePins(text: string): string[] {
    const sentences = text
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 24);
    const scored = sentences
        .filter((s) => /\d/.test(s) || /\$/.test(s) || /percent|pricing|renewal|pilot/i.test(s))
        .map((s) => (s.length > SNIPPET_LEN ? `${s.slice(0, SNIPPET_LEN - 1)}…` : s));
    return scored.slice(0, 4);
}

/** Server-side fact pins from context pack text (mirrors desktop extractor). */
export function extractContextQuickPins(contextText: string, latestAnswer?: string | null): string[] {
    const text = contextText.trim();
    const pins: string[] = [];
    if (latestAnswer?.trim()) pins.push(latestAnswer.trim());
    if (text) {
        pins.push(...(text.match(PRICE_PATTERN) ?? []));
        pins.push(...(text.match(DATE_PATTERN) ?? []));
        pins.push(...(text.match(EMAIL_PATTERN) ?? []));
        pins.push(...sentencePins(text));
    }
    return uniqueNonEmpty(pins);
}
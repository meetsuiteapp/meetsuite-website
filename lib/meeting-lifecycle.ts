/** A reservation must be confirmed live (audio capture + transcription socket open) within this time. */
export const RESERVATION_TTL_MS = 5 * 60_000;
/** Longest a charged meeting keeps live provider access open. */
export const ACTIVE_MAX_MS = 12 * 60 * 60_000;
/** Post-call analysis may be (re)tried this long after a meeting became active. */
export const ANALYSIS_WINDOW_MS = 24 * 60 * 60_000;
export const MEETING_ID_PATTERN = /^[a-f0-9-]{36}$/i;
export const MEETING_ID_HEADER = 'x-meetsuite-meeting-id';

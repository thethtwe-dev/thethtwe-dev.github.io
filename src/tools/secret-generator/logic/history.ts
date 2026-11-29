/** Session-only history helpers. Entries live in React state — never persisted. */

export const HISTORY_LIMIT = 10;

export interface HistoryEntry {
  readonly id: string;
  /** What kind of value this is, e.g. "Password" or "UUID v7". */
  readonly label: string;
  readonly value: string;
  /** Unix ms. */
  readonly createdAt: number;
}

/**
 * Prepend `entries` (newest first), skipping values already in the history or repeated
 * within `entries`, and keep at most `limit` items.
 */
export function addToHistory(
  history: readonly HistoryEntry[],
  entries: readonly HistoryEntry[],
  limit: number = HISTORY_LIMIT,
): HistoryEntry[] {
  const seen = new Set(history.map((entry) => entry.value));
  const fresh = entries.filter((entry) => {
    if (seen.has(entry.value)) return false;
    seen.add(entry.value);
    return true;
  });
  return [...fresh, ...history].slice(0, limit);
}

/** Fully masked preview: one bullet per character, capped so long values stay compact. */
export function maskSecret(value: string, maxLength = 24): string {
  return '•'.repeat(Math.min(value.length, maxLength));
}

/**
 * Plain-text find & replace. The query is always a literal string (escaped before it becomes a
 * RegExp), so search time is linear in the text and there is no user-supplied regex to sandbox.
 */

export interface SearchOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
}

export interface Match {
  start: number;
  end: number;
}

export interface Selection {
  start: number;
  end: number;
}

/** "Match X of Y" stops counting here; Replace all still replaces every match. */
export const MAX_MATCHES = 10_000;

/** Letters, combining marks (Burmese vowel signs), digits and underscore make up a word. */
const WORD_CHARACTER = '[\\p{L}\\p{M}\\p{N}_]';
const SYNTAX_CHARACTERS = /[\\^$.*+?()[\]{}|/]/g;

function escapeLiteral(text: string): string {
  return text.replace(SYNTAX_CHARACTERS, '\\$&');
}

/** The search pattern, or null for an empty query. */
export function searchPattern(query: string, options: SearchOptions): RegExp | null {
  if (query === '') return null;
  const literal = escapeLiteral(query);
  const source = options.wholeWord
    ? `(?<!${WORD_CHARACTER})${literal}(?!${WORD_CHARACTER})`
    : literal;
  return new RegExp(source, options.caseSensitive ? 'gu' : 'giu');
}

export interface SearchResult {
  matches: readonly Match[];
  /** True when there were more than MAX_MATCHES matches. */
  truncated: boolean;
}

const NO_MATCHES: SearchResult = { matches: [], truncated: false };

export function findMatches(text: string, query: string, options: SearchOptions): SearchResult {
  const pattern = searchPattern(query, options);
  if (!pattern) return NO_MATCHES;
  const matches: Match[] = [];
  for (const found of text.matchAll(pattern)) {
    if (matches.length === MAX_MATCHES) return { matches, truncated: true };
    matches.push({ start: found.index, end: found.index + found[0].length });
  }
  return { matches, truncated: false };
}

/** Replace every match. The replacement is literal: `$&` or `$1` are not expanded. */
export function replaceAllMatches(
  text: string,
  query: string,
  options: SearchOptions,
  replacement: string,
): { text: string; count: number } {
  const pattern = searchPattern(query, options);
  if (!pattern) return { text, count: 0 };
  let count = 0;
  const replaced = text.replace(pattern, () => {
    count += 1;
    return replacement;
  });
  return { text: replaced, count };
}

/** Index of the match the selection covers exactly, or -1. */
export function selectedMatchIndex(matches: readonly Match[], selection: Selection): number {
  return matches.findIndex(
    (match) => match.start === selection.start && match.end === selection.end,
  );
}

/** Where "Next" goes: after the selected match, else the first match at or after the caret. Wraps. */
export function nextMatchIndex(matches: readonly Match[], selection: Selection): number {
  if (matches.length === 0) return -1;
  const selected = selectedMatchIndex(matches, selection);
  if (selected !== -1) return (selected + 1) % matches.length;
  const after = matches.findIndex((match) => match.start >= selection.start);
  return after === -1 ? 0 : after;
}

/** Where "Previous" goes: before the selected match, else the last match before the caret. Wraps. */
export function previousMatchIndex(matches: readonly Match[], selection: Selection): number {
  if (matches.length === 0) return -1;
  const selected = selectedMatchIndex(matches, selection);
  if (selected !== -1) return (selected - 1 + matches.length) % matches.length;
  const before = matches.findLastIndex((match) => match.start < selection.start);
  return before === -1 ? matches.length - 1 : before;
}

/** The match "Match X of Y" refers to (and Replace acts on): the selected one, else the next. */
export function currentMatchIndex(matches: readonly Match[], selection: Selection): number {
  const selected = selectedMatchIndex(matches, selection);
  return selected === -1 ? nextMatchIndex(matches, selection) : selected;
}

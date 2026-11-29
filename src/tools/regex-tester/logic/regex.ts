/**
 * Pure regex helpers: compile with friendly errors, run with safe zero-length-match handling,
 * replace, and build highlight segments. Executed inside a Web Worker by the UI (see
 * `../regex.worker.ts`), but framework- and DOM-free so it is unit-tested directly.
 */

export const FLAGS = ['g', 'i', 'm', 's', 'u'] as const;
export type Flag = (typeof FLAGS)[number];

export const FLAG_DESCRIPTIONS: Readonly<Record<Flag, string>> = {
  g: 'global — find all matches',
  i: 'ignore case',
  m: 'multiline — ^ and $ match at line breaks',
  s: 'dotAll — . matches line breaks',
  u: 'unicode — code points and \\u{…}',
};

/** Default cap on reported matches (the preview stays responsive). */
export const MAX_MATCHES = 10_000;

export type CompileResult = { ok: true; regex: RegExp } | { ok: false; error: string };

/** Normalize a flag string to the supported flags in canonical order. */
export function normalizeFlags(flags: string): string {
  return FLAGS.filter((flag) => flags.includes(flag)).join('');
}

/** Compile without executing (safe on the main thread). Errors lose the engine's prefix. */
export function compileRegex(pattern: string, flags: string): CompileResult {
  try {
    return { ok: true, regex: new RegExp(pattern, flags) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      error: message.replace(/^Invalid regular expression: \/.*\/[a-z]*: /s, ''),
    };
  }
}

/** Split a pasted regex literal like `/ab+c/gi` into pattern and flags. */
export function parseRegexLiteral(text: string): { pattern: string; flags: string } | null {
  const match = /^\/(.+)\/([a-z]*)$/s.exec(text);
  if (!match) return null;
  const [, pattern = '', flags = ''] = match;
  // Flags are ASCII letters ([a-z]* above); reject any we don't support.
  if (!/^[gimsu]*$/.test(flags)) return null;
  return { pattern, flags: normalizeFlags(flags) };
}

/**
 * Name (or null) of each capturing group, by group number (index 0 = group 1). Skips escapes,
 * character classes and non-capturing / lookaround groups.
 */
export function captureGroupNames(pattern: string): (string | null)[] {
  const names: (string | null)[] = [];
  let inClass = false;
  for (let i = 0; i < pattern.length; i += 1) {
    const char = pattern[i];
    if (char === '\\') {
      i += 1;
      continue;
    }
    if (inClass) {
      if (char === ']') inClass = false;
      continue;
    }
    if (char === '[') {
      inClass = true;
      continue;
    }
    if (char !== '(') continue;
    if (pattern[i + 1] !== '?') {
      names.push(null);
      continue;
    }
    const named = /^\?<([A-Za-z_$][\w$]*)>/.exec(pattern.slice(i + 1));
    if (named) names.push(named[1] ?? null);
  }
  return names;
}

export interface MatchGroup {
  /** 1-based group number. */
  number: number;
  name: string | null;
  /** `undefined` when the group didn't participate. */
  value: string | undefined;
  start: number | null;
  end: number | null;
}

export interface RegexMatch {
  /** 0-based match number. */
  index: number;
  start: number;
  end: number;
  text: string;
  groups: MatchGroup[];
}

export interface RunRequest {
  pattern: string;
  flags: string;
  input: string;
  /** Replacement template; null skips replacing. */
  replacement: string | null;
  maxMatches?: number;
}

export interface RunResult {
  matches: RegexMatch[];
  /** More matches exist than were collected. */
  truncated: boolean;
  /** `input.replace(regex, replacement)` (all matches with `g`, otherwise the first). */
  replaced: string | null;
}

export type RunResponse = { ok: true; result: RunResult } | { ok: false; error: string };

/** Index after a zero-length match: one code point under `u`, otherwise one code unit. */
export function advanceIndex(input: string, index: number, unicode: boolean): number {
  if (!unicode || index + 1 >= input.length) return index + 1;
  const code = input.charCodeAt(index);
  const next = input.charCodeAt(index + 1);
  const isPair = code >= 0xd800 && code <= 0xdbff && next >= 0xdc00 && next <= 0xdfff;
  return index + (isPair ? 2 : 1);
}

function withIndicesFlag(pattern: string, flags: string): RegExp {
  try {
    return new RegExp(pattern, `${flags}d`);
  } catch {
    // Engines without the `d` flag: group positions are omitted.
    return new RegExp(pattern, flags);
  }
}

function toMatch(execResult: RegExpExecArray, index: number, names: (string | null)[]): RegexMatch {
  const start = execResult.index;
  const text = execResult[0];
  const groups: MatchGroup[] = [];
  for (let number = 1; number < execResult.length; number += 1) {
    const range = execResult.indices?.[number];
    groups.push({
      number,
      name: names[number - 1] ?? null,
      value: execResult[number],
      start: range ? range[0] : null,
      end: range ? range[1] : null,
    });
  }
  return { index, start, end: start + text.length, text, groups };
}

/** Run a regex over `input`: every match (with groups) and the optional replacement. */
export function runRegex({
  pattern,
  flags,
  input,
  replacement,
  maxMatches = MAX_MATCHES,
}: RunRequest): RunResponse {
  const compiled = compileRegex(pattern, flags);
  if (!compiled.ok) return compiled;

  const regex = withIndicesFlag(pattern, flags);
  const names = captureGroupNames(pattern);
  const matches: RegexMatch[] = [];
  let truncated = false;

  if (!regex.global) {
    const result = regex.exec(input);
    if (result) matches.push(toMatch(result, 0, names));
  } else {
    regex.lastIndex = 0;
    for (let result = regex.exec(input); result !== null; result = regex.exec(input)) {
      if (matches.length >= maxMatches) {
        truncated = true;
        break;
      }
      matches.push(toMatch(result, matches.length, names));
      // Zero-length matches don't move lastIndex; step past them to avoid an infinite loop.
      if (result[0] === '') regex.lastIndex = advanceIndex(input, regex.lastIndex, regex.unicode);
    }
  }

  const replaced = replacement === null ? null : input.replace(compiled.regex, replacement);
  return { ok: true, result: { matches, truncated, replaced } };
}

export type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'match'; text: string; match: number }
  | { kind: 'empty'; match: number };

/** Split `input` into plain text and matches (zero-length matches become markers). */
export function buildSegments(input: string, matches: readonly RegexMatch[]): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.start > cursor)
      segments.push({ kind: 'text', text: input.slice(cursor, match.start) });
    segments.push(
      match.text === ''
        ? { kind: 'empty', match: match.index }
        : { kind: 'match', text: match.text, match: match.index },
    );
    cursor = match.end;
  }
  if (cursor < input.length) segments.push({ kind: 'text', text: input.slice(cursor) });
  return segments;
}

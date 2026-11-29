import { type DiffOptions, intern, normalize } from './diff';
import { myersDiff } from './myers';

export interface Segment {
  text: string;
  changed: boolean;
}

/** Lines with more tokens than this skip word-level highlighting. */
export const MAX_INLINE_TOKENS = 600;

/** Words (letters, digits, underscore), runs of whitespace, and single punctuation marks. */
export function tokenize(line: string): string[] {
  return line.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];
}

function merge(segments: Segment[]): Segment[] {
  const merged: Segment[] = [];
  for (const segment of segments) {
    const last = merged[merged.length - 1];
    if (last?.changed === segment.changed) last.text += segment.text;
    else merged.push({ ...segment });
  }
  return merged;
}

/**
 * Word-level diff of a changed line pair: which parts of each side changed. Returns null when
 * the lines are too long to highlight cheaply.
 */
export function inlineDiff(
  oldLine: string,
  newLine: string,
  options: DiffOptions,
): { old: Segment[]; new: Segment[] } | null {
  const oldTokens = tokenize(oldLine);
  const newTokens = tokenize(newLine);
  if (oldTokens.length > MAX_INLINE_TOKENS || newTokens.length > MAX_INLINE_TOKENS) return null;

  const table = new Map<string, number>();
  const key = (token: string) =>
    options.ignoreWhitespace && /^\s+$/.test(token) ? ' ' : normalize(token, options);
  const edits = myersDiff(intern(oldTokens.map(key), table), intern(newTokens.map(key), table));
  if (!edits) return null;

  const oldSegments: Segment[] = [];
  const newSegments: Segment[] = [];
  for (const edit of edits) {
    if (edit.type === 'equal') {
      oldSegments.push({ text: oldTokens[edit.a] ?? '', changed: false });
      newSegments.push({ text: newTokens[edit.b] ?? '', changed: false });
    } else if (edit.type === 'delete') {
      oldSegments.push({ text: oldTokens[edit.a] ?? '', changed: true });
    } else {
      newSegments.push({ text: newTokens[edit.b] ?? '', changed: true });
    }
  }
  return { old: merge(oldSegments), new: merge(newSegments) };
}

import { myersDiff } from './myers';

export interface DiffOptions {
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
}

/** Inputs above this many lines (per side) aren't diffed, to keep the tab responsive. */
export const MAX_LINES = 20_000;
/** Above this edit distance the diff falls back to "replace everything". */
export const MAX_EDIT_DISTANCE = 5_000;

export interface SplitText {
  lines: string[];
  /** Whether the text ends with a line break (matters for patches). */
  endsWithNewline: boolean;
}

export type DiffRow =
  | { type: 'equal'; oldLine: number; newLine: number; oldText: string; newText: string }
  | { type: 'delete'; oldLine: number; text: string }
  | { type: 'insert'; newLine: number; text: string };

export interface LineDiff {
  rows: DiffRow[];
  stats: { added: number; removed: number; unchanged: number };
  /** True when the inputs were too different and a full replace was shown instead. */
  simplified: boolean;
  old: SplitText;
  new: SplitText;
}

export type LineDiffResult =
  | { ok: true; diff: LineDiff }
  | { ok: false; reason: 'too-large'; oldLines: number; newLines: number };

/** Split on LF / CRLF / CR. A trailing line break doesn't create an extra empty line. */
export function splitLines(text: string): SplitText {
  if (text === '') return { lines: [], endsWithNewline: false };
  const lines = text.split(/\r\n|\n|\r/);
  const endsWithNewline = lines[lines.length - 1] === '';
  if (endsWithNewline) lines.pop();
  return { lines, endsWithNewline };
}

/** Comparison key for a line or token under the given options. */
export function normalize(text: string, options: DiffOptions): string {
  let key = options.ignoreWhitespace ? text.replace(/\s+/g, '') : text;
  if (options.ignoreCase) key = key.toLowerCase();
  return key;
}

/** Map strings to small integers so the diff compares numbers, not strings. */
export function intern(keys: readonly string[], table: Map<string, number>): Int32Array {
  const ids = new Int32Array(keys.length);
  keys.forEach((key, index) => {
    let id = table.get(key);
    if (id === undefined) {
      id = table.size;
      table.set(key, id);
    }
    ids[index] = id;
  });
  return ids;
}

export function diffLines(
  oldText: string,
  newText: string,
  options: DiffOptions,
  { maxLines = MAX_LINES, maxEditDistance = MAX_EDIT_DISTANCE } = {},
): LineDiffResult {
  const oldSplit = splitLines(oldText);
  const newSplit = splitLines(newText);
  if (oldSplit.lines.length > maxLines || newSplit.lines.length > maxLines) {
    return {
      ok: false,
      reason: 'too-large',
      oldLines: oldSplit.lines.length,
      newLines: newSplit.lines.length,
    };
  }

  const oldKeys = oldSplit.lines.map((line) => normalize(line, options));
  const newKeys = newSplit.lines.map((line) => normalize(line, options));
  // A missing final newline makes the last line differ (as in `diff` / `git diff`).
  if (oldSplit.endsWithNewline !== newSplit.endsWithNewline) {
    const side = oldSplit.endsWithNewline ? newKeys : oldKeys;
    const last = side.length - 1;
    if (last >= 0) side[last] = `${side[last] ?? ''}\u0000no-newline`;
  }
  const table = new Map<string, number>();
  const edits = myersDiff(intern(oldKeys, table), intern(newKeys, table), maxEditDistance);

  const rows: DiffRow[] = [];
  const simplified = edits === null;
  if (edits) {
    for (const edit of edits) {
      if (edit.type === 'equal') {
        rows.push({
          type: 'equal',
          oldLine: edit.a + 1,
          newLine: edit.b + 1,
          oldText: oldSplit.lines[edit.a] ?? '',
          newText: newSplit.lines[edit.b] ?? '',
        });
      } else if (edit.type === 'delete') {
        rows.push({ type: 'delete', oldLine: edit.a + 1, text: oldSplit.lines[edit.a] ?? '' });
      } else {
        rows.push({ type: 'insert', newLine: edit.b + 1, text: newSplit.lines[edit.b] ?? '' });
      }
    }
  } else {
    oldSplit.lines.forEach((text, index) =>
      rows.push({ type: 'delete', oldLine: index + 1, text }),
    );
    newSplit.lines.forEach((text, index) =>
      rows.push({ type: 'insert', newLine: index + 1, text }),
    );
  }

  const stats = { added: 0, removed: 0, unchanged: 0 };
  for (const row of rows) {
    if (row.type === 'equal') stats.unchanged += 1;
    else if (row.type === 'delete') stats.removed += 1;
    else stats.added += 1;
  }
  return { ok: true, diff: { rows, stats, simplified, old: oldSplit, new: newSplit } };
}

import type { DiffRow, LineDiff } from './diff';

export interface UnifiedOptions {
  oldName?: string;
  newName?: string;
  context?: number;
}

const NO_NEWLINE = '\\ No newline at end of file';

/** `start,count` per GNU diff: `,count` omitted when 1; start is the line before when count is 0. */
function range(start: number, count: number): string {
  if (count === 0) return `${start - 1},0`;
  return count === 1 ? `${start}` : `${start},${count}`;
}

/**
 * Unified diff (as produced by `diff -u` / `git diff`), applicable with `patch` or `git apply`.
 * Context lines use the original text. Returns `''` when there are no changes.
 */
export function toUnifiedDiff(
  diff: LineDiff,
  { oldName = 'original', newName = 'modified', context = 3 }: UnifiedOptions = {},
): string {
  const { rows } = diff;
  const changeIndexes = rows.flatMap((row, index) => (row.type === 'equal' ? [] : [index]));
  if (changeIndexes.length === 0) return '';

  // Group changes whose context windows touch into hunks of row ranges [from, to).
  const hunks: [number, number][] = [];
  for (const index of changeIndexes) {
    const from = Math.max(0, index - context);
    const to = Math.min(rows.length, index + context + 1);
    const last = hunks[hunks.length - 1];
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else hunks.push([from, to]);
  }

  const oldCount = diff.old.lines.length;
  const newCount = diff.new.lines.length;
  const lines = [`--- ${oldName}`, `+++ ${newName}`];

  for (const [from, to] of hunks) {
    const slice: DiffRow[] = rows.slice(from, to);
    let oldStart = 0;
    let newStart = 0;
    let oldLen = 0;
    let newLen = 0;
    const body: string[] = [];
    for (const row of slice) {
      // First line number on each side within this hunk.
      if (oldStart === 0 && row.type !== 'insert') oldStart = row.oldLine;
      if (newStart === 0 && row.type !== 'delete') newStart = row.newLine;
      if (row.type === 'equal') {
        oldLen += 1;
        newLen += 1;
        body.push(` ${row.oldText}`);
        if (row.oldLine === oldCount && !diff.old.endsWithNewline) body.push(NO_NEWLINE);
      } else if (row.type === 'delete') {
        oldLen += 1;
        body.push(`-${row.text}`);
        if (row.oldLine === oldCount && !diff.old.endsWithNewline) body.push(NO_NEWLINE);
      } else {
        newLen += 1;
        body.push(`+${row.text}`);
        if (row.newLine === newCount && !diff.new.endsWithNewline) body.push(NO_NEWLINE);
      }
    }
    // A side with no lines in this hunk is anchored after the preceding line (start 0 = file start).
    if (oldLen === 0) oldStart = previousLine(rows, from, 'old') + 1;
    if (newLen === 0) newStart = previousLine(rows, from, 'new') + 1;
    lines.push(`@@ -${range(oldStart, oldLen)} +${range(newStart, newLen)} @@`, ...body);
  }
  return `${lines.join('\n')}\n`;
}

/** Last line number on a side before row `index` (0 if none). */
function previousLine(rows: readonly DiffRow[], index: number, side: 'old' | 'new'): number {
  for (let i = index - 1; i >= 0; i -= 1) {
    const row = rows[i];
    if (!row) continue;
    if (side === 'old' && row.type !== 'insert') return row.oldLine;
    if (side === 'new' && row.type !== 'delete') return row.newLine;
  }
  return 0;
}

import { describe, expect, it } from 'vitest';

import { diffLines, type DiffOptions, splitLines } from './diff';
import { inlineDiff, tokenize } from './inline';
import { type Edit, myersDiff } from './myers';
import { toUnifiedDiff } from './unified';
import { buildView } from './view';

const PLAIN: DiffOptions = { ignoreWhitespace: false, ignoreCase: false };

function lcsLength(a: readonly number[], b: readonly number[]): number {
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const row = table[i];
      const prev = table[i - 1];
      if (!row || !prev) continue;
      row[j] =
        a[i - 1] === b[j - 1] ? (prev[j - 1] ?? 0) + 1 : Math.max(prev[j] ?? 0, row[j - 1] ?? 0);
    }
  }
  return table[a.length]?.[b.length] ?? 0;
}

/** Check an edit script walks both sequences in order and pairs only equal items. */
function expectValidScript(edits: readonly Edit[], a: readonly number[], b: readonly number[]) {
  let i = 0;
  let j = 0;
  for (const edit of edits) {
    if (edit.type === 'equal') {
      expect([edit.a, edit.b]).toEqual([i, j]);
      expect(a[i]).toBe(b[j]);
      i += 1;
      j += 1;
    } else if (edit.type === 'delete') {
      expect(edit.a).toBe(i);
      i += 1;
    } else {
      expect(edit.b).toBe(j);
      j += 1;
    }
  }
  expect([i, j]).toEqual([a.length, b.length]);
}

function randomSequence(): number[] {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const length = (bytes[0] ?? 0) % 25;
  return Array.from(bytes.slice(1, length + 1), (byte) => byte % 3);
}

const chars = (text: string) => Array.from(text, (char) => char.charCodeAt(0));

describe('myersDiff', () => {
  it('finds the minimal script for the classic ABCABBA / CBABAC example (D = 5)', () => {
    const a = chars('ABCABBA');
    const b = chars('CBABAC');
    const edits = myersDiff(a, b);
    if (!edits) throw new Error('no script');
    expectValidScript(edits, a, b);
    expect(edits.filter((edit) => edit.type !== 'equal')).toHaveLength(5);
  });

  it('handles identical and empty inputs', () => {
    expect(myersDiff([1, 2], [1, 2])?.every((edit) => edit.type === 'equal')).toBe(true);
    expect(myersDiff([], [1])).toEqual([{ type: 'insert', b: 0 }]);
    expect(myersDiff([1], [])).toEqual([{ type: 'delete', a: 0 }]);
    expect(myersDiff([], [])).toEqual([]);
  });

  it('is valid and minimal on 300 random sequence pairs', () => {
    for (let run = 0; run < 300; run += 1) {
      const a = randomSequence();
      const b = randomSequence();
      const edits = myersDiff(a, b);
      if (!edits) throw new Error('no script');
      expectValidScript(edits, a, b);
      const changes = edits.filter((edit) => edit.type !== 'equal').length;
      expect(changes).toBe(a.length + b.length - 2 * lcsLength(a, b));
    }
  });

  it('gives up beyond the edit budget', () => {
    expect(myersDiff(chars('abcdef'), chars('uvwxyz'), 3)).toBeNull();
    expect(myersDiff(chars('abcdef'), chars('abXdef'), 2)).not.toBeNull();
  });
});

describe('splitLines', () => {
  it('splits LF, CRLF and CR, tracking the final newline', () => {
    expect(splitLines('')).toEqual({ lines: [], endsWithNewline: false });
    expect(splitLines('a')).toEqual({ lines: ['a'], endsWithNewline: false });
    expect(splitLines('a\n')).toEqual({ lines: ['a'], endsWithNewline: true });
    expect(splitLines('a\r\nb\rc\n\n')).toEqual({
      lines: ['a', 'b', 'c', ''],
      endsWithNewline: true,
    });
  });
});

describe('diffLines', () => {
  it('reports added, removed and unchanged lines', () => {
    const result = diffLines('one\ntwo\nthree\n', 'one\n2\nthree\nfour\n', PLAIN);
    if (!result.ok) throw new Error('too large');
    expect(result.diff.stats).toEqual({ added: 2, removed: 1, unchanged: 2 });
    expect(result.diff.rows.map((row) => row.type)).toEqual([
      'equal',
      'delete',
      'insert',
      'equal',
      'insert',
    ]);
  });

  it('can ignore whitespace and case', () => {
    const result = diffLines('Hello  World\n\tindented\n', 'hello world\nindented\n', {
      ignoreWhitespace: true,
      ignoreCase: true,
    });
    expect(result.ok && result.diff.stats).toEqual({ added: 0, removed: 0, unchanged: 2 });
    const strict = diffLines('Hello\n', 'hello\n', PLAIN);
    expect(strict.ok && strict.diff.stats.unchanged).toBe(0);
  });

  it('treats a missing final newline as a change to the last line', () => {
    const result = diffLines('a\nb', 'a\nb\n', PLAIN);
    expect(result.ok && result.diff.stats).toEqual({ added: 1, removed: 1, unchanged: 1 });
  });

  it('falls back to a simplified diff beyond the edit budget, and refuses huge inputs', () => {
    const simplified = diffLines('a\nb\nc\n', 'x\ny\nz\n', PLAIN, { maxEditDistance: 2 });
    expect(simplified.ok && simplified.diff.simplified).toBe(true);
    expect(simplified.ok && simplified.diff.stats).toEqual({ added: 3, removed: 3, unchanged: 0 });
    expect(diffLines('a\nb\nc', 'a', PLAIN, { maxLines: 2 })).toEqual({
      ok: false,
      reason: 'too-large',
      oldLines: 3,
      newLines: 1,
    });
  });
});

describe('inline word diff', () => {
  it('tokenizes words, whitespace and punctuation (Unicode aware)', () => {
    expect(tokenize('const café = f(x);')).toEqual([
      'const',
      ' ',
      'café',
      ' ',
      '=',
      ' ',
      'f',
      '(',
      'x',
      ')',
      ';',
    ]);
  });

  it('marks only the changed tokens', () => {
    expect(inlineDiff('const a = 1;', 'const b = 1;', PLAIN)).toEqual({
      old: [
        { text: 'const ', changed: false },
        { text: 'a', changed: true },
        { text: ' = 1;', changed: false },
      ],
      new: [
        { text: 'const ', changed: false },
        { text: 'b', changed: true },
        { text: ' = 1;', changed: false },
      ],
    });
  });
});

describe('buildView', () => {
  const lines = (count: number, change?: number) =>
    Array.from({ length: count }, (_, i) => (i + 1 === change ? 'CHANGED' : `line ${i + 1}`)).join(
      '\n',
    );

  it('collapses unchanged runs outside the context window', () => {
    const result = diffLines(lines(20), lines(20, 10), PLAIN);
    if (!result.ok) throw new Error('too large');
    const view = buildView(result.diff, { ...PLAIN, context: 3 });
    expect(view.map((item) => (item.kind === 'skip' ? `skip:${item.count}` : item.kind))).toEqual([
      'skip:6',
      'equal',
      'equal',
      'equal',
      'change',
      'equal',
      'equal',
      'equal',
      'skip:7',
    ]);
    const change = view.find((item) => item.kind === 'change');
    expect(
      change?.kind === 'change' && change.deleted[0]?.segments?.some((segment) => segment.changed),
    ).toBe(true);
  });

  it('shows everything when context is null', () => {
    const result = diffLines(lines(20), lines(20, 10), PLAIN);
    if (!result.ok) throw new Error('too large');
    expect(
      buildView(result.diff, { ...PLAIN, context: null }).filter((item) => item.kind === 'equal'),
    ).toHaveLength(19);
  });
});

describe('toUnifiedDiff', () => {
  const unified = (a: string, b: string, context = 3) => {
    const result = diffLines(a, b, PLAIN);
    if (!result.ok) throw new Error('too large');
    return toUnifiedDiff(result.diff, { context });
  };

  it('produces standard unified hunks', () => {
    expect(unified('one\ntwo\nthree\n', 'one\n2\nthree\nfour\n')).toBe(
      '--- original\n+++ modified\n@@ -1,3 +1,4 @@\n one\n-two\n+2\n three\n+four\n',
    );
  });

  it('anchors zero-length ranges like GNU diff', () => {
    expect(unified('a\nb\n', 'x\na\nb\n', 0)).toBe(
      '--- original\n+++ modified\n@@ -0,0 +1 @@\n+x\n',
    );
    expect(unified('a\nb\n', 'a\n', 0)).toBe('--- original\n+++ modified\n@@ -2 +1,0 @@\n-b\n');
    expect(unified('a\nb\nc\n', 'a\nX\nb\nc\n', 0)).toBe(
      '--- original\n+++ modified\n@@ -1,0 +2 @@\n+X\n',
    );
  });

  it('splits distant changes into separate hunks', () => {
    const a = Array.from({ length: 20 }, (_, i) => `l${i + 1}`).join('\n') + '\n';
    const b = a.replace('l2\n', 'L2\n').replace('l18\n', 'L18\n');
    expect(unified(a, b).match(/^@@/gm)).toHaveLength(2);
  });

  it('marks a missing final newline', () => {
    expect(unified('a\nb', 'a\nc\n')).toBe(
      '--- original\n+++ modified\n@@ -1,2 +1,2 @@\n a\n-b\n\\ No newline at end of file\n+c\n',
    );
  });

  it('returns an empty string when nothing changed', () => {
    expect(unified('same\n', 'same\n')).toBe('');
  });
});

import { graphemes, words } from '@/utils/segment';

/** Line-ending style of a file. The editor itself always holds LF (a textarea normalises CRLF). */
export type Eol = 'lf' | 'crlf';

export const EOL_LABELS: Readonly<Record<Eol, string>> = { lf: 'LF', crlf: 'CRLF' };

/** CRLF and lone CR become LF, as a textarea would store them. */
export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

/** The line endings a file uses: CRLF when at least half of its line breaks are CRLF. */
export function detectEol(raw: string): Eol {
  const crlf = raw.match(/\r\n/g)?.length ?? 0;
  if (crlf === 0) return 'lf';
  const lfOnly = (raw.match(/\n/g)?.length ?? 0) - crlf;
  return crlf >= lfOnly ? 'crlf' : 'lf';
}

/** Editor text (LF) written back with the file's own line endings. */
export function withEol(text: string, eol: Eol): string {
  return eol === 'crlf' ? text.replace(/\n/g, '\r\n') : text;
}

export interface CursorPosition {
  /** 1-based line number. */
  line: number;
  /** 1-based column, counted in Unicode code points (an emoji is one column). */
  column: number;
}

/** Line and column of a textarea offset (`selectionStart`, in UTF-16 code units). */
export function cursorPosition(text: string, offset: number): CursorPosition {
  const end = Math.max(0, Math.min(Math.trunc(offset), text.length));
  let line = 1;
  let lineStart = 0;
  for (let index = text.indexOf('\n'); index !== -1 && index < end;) {
    line += 1;
    lineStart = index + 1;
    index = text.indexOf('\n', lineStart);
  }
  return { line, column: Array.from(text.slice(lineStart, end)).length + 1 };
}

export interface DocumentStats {
  words: number;
  /** User-perceived characters (grapheme clusters). */
  characters: number;
  /** Lines as the editor numbers them: an empty note has line 1, "a\n" has two. */
  lines: number;
}

export function lineCount(text: string): number {
  let lines = 1;
  for (let index = text.indexOf('\n'); index !== -1; index = text.indexOf('\n', index + 1)) {
    lines += 1;
  }
  return lines;
}

export function documentStats(text: string): DocumentStats {
  return {
    words: words(text).length,
    characters: graphemes(text).length,
    lines: lineCount(text),
  };
}

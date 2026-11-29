import { describe, expect, it } from 'vitest';

import {
  cursorPosition,
  detectEol,
  documentStats,
  lineCount,
  normalizeNewlines,
  withEol,
} from './text';

describe('cursorPosition', () => {
  const text = 'first line\nsecond\n\nfourth';

  it('reports 1-based line and column', () => {
    expect(cursorPosition('', 0)).toEqual({ line: 1, column: 1 });
    expect(cursorPosition(text, 0)).toEqual({ line: 1, column: 1 });
    expect(cursorPosition(text, 5)).toEqual({ line: 1, column: 6 });
    expect(cursorPosition(text, 10)).toEqual({ line: 1, column: 11 }); // just before \n
    expect(cursorPosition(text, 11)).toEqual({ line: 2, column: 1 }); // just after \n
    expect(cursorPosition(text, 18)).toEqual({ line: 3, column: 1 }); // the empty line
    expect(cursorPosition(text, text.length)).toEqual({ line: 4, column: 7 });
  });

  it('counts columns in code points and clamps the offset', () => {
    const emoji = 'a😀b'; // the emoji is two UTF-16 units
    expect(cursorPosition(emoji, 3)).toEqual({ line: 1, column: 3 });
    expect(cursorPosition(emoji, 4)).toEqual({ line: 1, column: 4 });
    expect(cursorPosition('မင်္ဂလာ', 3)).toEqual({ line: 1, column: 4 });
    expect(cursorPosition('ab\ncd', 99)).toEqual({ line: 2, column: 3 });
    expect(cursorPosition('ab\ncd', -4)).toEqual({ line: 1, column: 1 });
  });
});

describe('line endings', () => {
  it('normalises CRLF and CR to LF', () => {
    expect(normalizeNewlines('a\r\nb\rc\nd')).toBe('a\nb\nc\nd');
  });

  it('detects the dominant style and writes it back', () => {
    expect(detectEol('a\nb\n')).toBe('lf');
    expect(detectEol('a\r\nb\r\n')).toBe('crlf');
    expect(detectEol('a\r\nb\nc\n')).toBe('lf');
    expect(detectEol('a\r\nb\r\nc\n')).toBe('crlf');
    expect(detectEol('no breaks')).toBe('lf');
    expect(withEol('a\nb\n', 'crlf')).toBe('a\r\nb\r\n');
    expect(withEol('a\nb\n', 'lf')).toBe('a\nb\n');
  });
});

describe('documentStats', () => {
  it('counts words, characters and editor lines', () => {
    expect(documentStats('')).toEqual({ words: 0, characters: 0, lines: 1 });
    expect(documentStats('Hello world\nsecond line\n')).toEqual({
      words: 4,
      characters: 24,
      lines: 3,
    });
    expect(documentStats('👨‍👩‍👧 é').characters).toBe(3);
    expect(documentStats('မင်္ဂလာပါ။ နေကောင်းလား။').words).toBe(5);
    expect(lineCount('a\n\nb')).toBe(3);
  });
});

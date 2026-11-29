import { describe, expect, it } from 'vitest';

import { STOP_WORDS, topWords } from './frequency';
import { computeStats, formatDuration, splitLines, utf8ByteLength } from './stats';

describe('computeStats', () => {
  it('returns zeros for empty text', () => {
    expect(computeStats('')).toEqual({
      words: 0,
      characters: 0,
      charactersNoSpaces: 0,
      lines: 0,
      nonEmptyLines: 0,
      paragraphs: 0,
      sentences: 0,
      bytes: 0,
      readingSeconds: 0,
      speakingSeconds: 0,
    });
  });

  it('counts a multi-paragraph text', () => {
    const text = 'Hello world. This is café!\n\n  \nSecond paragraph here.\nStill second.\n';
    expect(computeStats(text)).toEqual({
      words: 10,
      characters: text.length,
      charactersNoSpaces: text.replace(/\s/g, '').length,
      lines: 5,
      nonEmptyLines: 3,
      paragraphs: 2,
      sentences: 4,
      bytes: text.length + 1, // é is 2 bytes
      readingSeconds: 3,
      speakingSeconds: 5,
    });
  });

  it('computes reading and speaking time from 200 / 130 wpm', () => {
    const text = 'word '.repeat(400);
    expect(computeStats(text).readingSeconds).toBe(120);
    expect(computeStats(text).speakingSeconds).toBe(185);
  });
});

describe('helpers', () => {
  it('measures UTF-8 size like TextEncoder', () => {
    for (const sample of ['', 'abc', 'café', '你好', '🇲🇲👨‍👩‍👧', '\ud800 lone surrogate']) {
      expect(utf8ByteLength(sample)).toBe(new TextEncoder().encode(sample).length);
    }
  });

  it('splits lines like an editor, ignoring one trailing break', () => {
    expect(splitLines('')).toEqual([]);
    expect(splitLines('a')).toEqual(['a']);
    expect(splitLines('a\n')).toEqual(['a']);
    expect(splitLines('a\r\nb\rc\n\n')).toEqual(['a', 'b', 'c', '']);
    expect(splitLines('\n')).toEqual(['']);
  });

  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0 sec');
    expect(formatDuration(45)).toBe('45 sec');
    expect(formatDuration(120)).toBe('2 min');
    expect(formatDuration(150)).toBe('2 min 30 sec');
    expect(formatDuration(3600)).toBe('1 h');
    expect(formatDuration(3720)).toBe('1 h 2 min');
  });
});

describe('topWords', () => {
  const text = 'The cat and the hat. The CAT sat! A cat’s hat? 42 42 42';

  it('ranks words case-insensitively, skipping numbers', () => {
    expect(topWords(text, { limit: 3 })).toEqual([
      { word: 'the', count: 3 },
      { word: 'cat', count: 2 },
      { word: 'hat', count: 2 },
    ]);
  });

  it('can ignore common English words', () => {
    expect(STOP_WORDS.has('the')).toBe(true);
    expect(topWords('b b b x 字 字', { ignoreStopWords: true })).toEqual([
      { word: '字', count: 2 },
    ]);
    expect(topWords(text, { ignoreStopWords: true })).toEqual([
      { word: 'cat', count: 2 },
      { word: 'hat', count: 2 },
      { word: "cat's", count: 1 },
      { word: 'sat', count: 1 },
    ]);
  });
});

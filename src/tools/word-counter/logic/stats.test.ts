import { describe, expect, it } from 'vitest';

import { STOP_WORDS, topWords } from './frequency';
import { graphemes, sentenceCount, words } from './segment';
import { computeStats, formatDuration, splitLines, utf8ByteLength } from './stats';

const FALLBACK = { useSegmenter: false } as const;

describe('words', () => {
  it('counts words with Intl.Segmenter, keeping hyphenated compounds together', () => {
    expect(words('Don’t stop — it’s 3.14 e-mail U.S.A. ok?')).toEqual([
      'Don’t',
      'stop',
      'it’s',
      '3.14',
      'e-mail',
      'U.S.A',
      'ok',
    ]);
    expect(words('state-of-the-art')).toEqual(['state-of-the-art']);
    expect(words('a - b and c- d')).toEqual(['a', 'b', 'and', 'c', 'd']);
  });

  it('segments scripts written without spaces', () => {
    expect(words('你好世界')).toEqual(['你好', '世界']);
    expect(words('မင်္ဂလာပါ။ နေကောင်းလား။')).toHaveLength(5);
  });

  it('falls back to a Unicode regex without Intl.Segmenter', () => {
    expect(words('Don’t stop — it’s 3.14 e-mail café', FALLBACK)).toEqual([
      'Don’t',
      'stop',
      'it’s',
      '3.14',
      'e-mail',
      'café',
    ]);
    expect(words('', FALLBACK)).toEqual([]);
  });
});

describe('graphemes and sentences', () => {
  it('counts user-perceived characters', () => {
    expect(graphemes('👨‍👩‍👧é🇲🇲')).toHaveLength(3);
    expect(graphemes('e\u0301')).toHaveLength(1); // e + combining acute
    expect(graphemes('e\u0301a', FALLBACK)).toHaveLength(2);
  });

  it('counts sentences, ignoring fragments without letters or digits', () => {
    expect(sentenceCount('Hello there. How are you? Fine!')).toBe(3);
    expect(sentenceCount('Version 3.14 is out. Great!')).toBe(2);
    expect(sentenceCount('...')).toBe(0);
    expect(sentenceCount('This sentence is\nhard-wrapped. And a\nsecond one.')).toBe(2);
    expect(sentenceCount('A heading\n\nBody text here.')).toBe(2);
    expect(sentenceCount('wrapped\nline. two', FALLBACK)).toBe(2);
    expect(sentenceCount('One. Two! Three?', FALLBACK)).toBe(3);
    expect(sentenceCount('ပထမ။ ဒုတိယ။', FALLBACK)).toBe(2);
  });
});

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

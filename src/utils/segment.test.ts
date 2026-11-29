import { describe, expect, it } from 'vitest';

import { graphemes, sentenceCount, words } from './segment';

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

import { describe, expect, it } from 'vitest';

import {
  currentMatchIndex,
  findMatches,
  MAX_MATCHES,
  nextMatchIndex,
  previousMatchIndex,
  replaceAllMatches,
  searchPattern,
} from './search';

const ANY = { caseSensitive: false, wholeWord: false };
const CASE = { caseSensitive: true, wholeWord: false };
const WORD = { caseSensitive: false, wholeWord: true };

const starts = (text: string, query: string, options = ANY) =>
  findMatches(text, query, options).matches.map((match) => match.start);

describe('findMatches', () => {
  it('is case-insensitive by default and case-sensitive on request', () => {
    const text = 'Cat cat CAT concat';
    expect(starts(text, 'cat')).toEqual([0, 4, 8, 15]);
    expect(starts(text, 'cat', CASE)).toEqual([4, 15]);
  });

  it('matches whole words only on request, including non-Latin scripts', () => {
    expect(starts('cat concat cat_x cat.', 'cat', WORD)).toEqual([0, 17]);
    expect(starts('ကား ကားဆရာ', 'ကား', WORD)).toEqual([0]);
    expect(starts('naïve naïveté', 'naïve', WORD)).toEqual([0]);
  });

  it('treats the query literally', () => {
    expect(starts('a.b axb (x) [y] $1 a+b', 'a.b')).toEqual([0]);
    expect(starts('(x) [y] {z} a|b c\\d ^$', '(x)')).toEqual([0]);
    expect(starts('f(x) [y] {z} a|b c\\d ^$', 'c\\d')).toEqual([17]);
    expect(starts('price $1.00 or $1', '$1')).toEqual([6, 15]);
    expect(starts('a-b a-b', 'a-b', WORD)).toEqual([0, 4]);
    expect(searchPattern('', ANY)).toBeNull();
    expect(starts('anything', '')).toEqual([]);
  });

  it('returns UTF-16 offsets usable with setSelectionRange', () => {
    const text = '😀 hi 😀 hi';
    expect(findMatches(text, 'hi', ANY).matches).toEqual([
      { start: 3, end: 5 },
      { start: 9, end: 11 },
    ]);
  });

  it('caps the count of matches it reports', () => {
    const result = findMatches('a'.repeat(MAX_MATCHES + 5), 'a', ANY);
    expect(result.matches).toHaveLength(MAX_MATCHES);
    expect(result.truncated).toBe(true);
  });
});

describe('replaceAllMatches', () => {
  it('replaces every match literally and counts them', () => {
    expect(replaceAllMatches('Cat cat CAT', 'cat', ANY, 'dog')).toEqual({
      text: 'dog dog dog',
      count: 3,
    });
    expect(replaceAllMatches('Cat cat CAT', 'cat', CASE, 'dog')).toEqual({
      text: 'Cat dog CAT',
      count: 1,
    });
    expect(replaceAllMatches('cat concat', 'cat', WORD, '$&-$1')).toEqual({
      text: '$&-$1 concat',
      count: 1,
    });
    expect(replaceAllMatches('abc', '', ANY, 'x')).toEqual({ text: 'abc', count: 0 });
    expect(replaceAllMatches('aaa', 'a', ANY, '')).toEqual({ text: '', count: 3 });
  });

  it('replaces beyond the reporting cap', () => {
    expect(replaceAllMatches('a'.repeat(MAX_MATCHES + 5), 'a', ANY, 'b').count).toBe(
      MAX_MATCHES + 5,
    );
  });
});

describe('match navigation', () => {
  const { matches } = findMatches('one two one two one', 'one', ANY); // starts 0, 8, 16
  const caret = (at: number) => ({ start: at, end: at });

  it('goes to the next match from the caret or from the selected match, wrapping', () => {
    expect(nextMatchIndex(matches, caret(0))).toBe(0);
    expect(nextMatchIndex(matches, caret(1))).toBe(1);
    expect(nextMatchIndex(matches, caret(17))).toBe(0);
    expect(nextMatchIndex(matches, { start: 8, end: 11 })).toBe(2);
    expect(nextMatchIndex(matches, { start: 16, end: 19 })).toBe(0);
    expect(nextMatchIndex([], caret(0))).toBe(-1);
  });

  it('goes to the previous match, wrapping', () => {
    expect(previousMatchIndex(matches, caret(0))).toBe(2);
    expect(previousMatchIndex(matches, caret(9))).toBe(1);
    expect(previousMatchIndex(matches, { start: 8, end: 11 })).toBe(0);
    expect(previousMatchIndex(matches, { start: 0, end: 3 })).toBe(2);
    expect(previousMatchIndex([], caret(0))).toBe(-1);
  });

  it('reports the selected match, else the next one, as current', () => {
    expect(currentMatchIndex(matches, { start: 8, end: 11 })).toBe(1);
    expect(currentMatchIndex(matches, caret(12))).toBe(2);
    expect(currentMatchIndex(matches, { start: 1, end: 5 })).toBe(1);
  });
});

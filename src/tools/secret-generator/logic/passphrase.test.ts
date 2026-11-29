import { describe, expect, it } from 'vitest';

import {
  applyCasing,
  DEFAULT_PASSPHRASE_OPTIONS,
  generatePassphrase,
  generatePassphrases,
  passphraseEntropyBits,
  type PassphraseOptions,
} from './passphrase';
import { WORDLIST } from './wordlist';

const options = (overrides: Partial<PassphraseOptions> = {}): PassphraseOptions => ({
  ...DEFAULT_PASSPHRASE_OPTIONS,
  ...overrides,
});
const WORDS = new Set(WORDLIST);

describe('WORDLIST', () => {
  it('has at least 1,024 distinct words', () => {
    expect(WORDLIST.length).toBeGreaterThanOrEqual(1024);
    expect(new Set(WORDLIST).size).toBe(WORDLIST.length);
  });

  it('contains only short, lowercase a–z words, sorted', () => {
    for (const word of WORDLIST) expect(word).toMatch(/^[a-z]{3,8}$/);
    expect([...WORDLIST].sort()).toEqual(WORDLIST);
  });

  it('is frozen', () => {
    expect(Object.isFrozen(WORDLIST)).toBe(true);
  });
});

describe('generatePassphrase', () => {
  it('joins the requested number of wordlist words with the separator', () => {
    for (const separator of ['-', '_', '.', ' '] as const) {
      const words = generatePassphrase(options({ wordCount: 6, separator })).split(separator);
      expect(words).toHaveLength(6);
      for (const word of words) expect(WORDS.has(word)).toBe(true);
    }
  });

  it('supports no separator', () => {
    expect(generatePassphrase(options({ wordCount: 3, separator: '' }))).toMatch(/^[a-z]{9,24}$/);
  });

  it('applies casing', () => {
    expect(generatePassphrase(options({ casing: 'upper' }))).toMatch(/^[A-Z]+(-[A-Z]+)*$/);
    expect(generatePassphrase(options({ casing: 'title' }))).toMatch(
      /^[A-Z][a-z]+(-[A-Z][a-z]+)*$/,
    );
    expect(generatePassphrase(options({ casing: 'lower' }))).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(applyCasing('maple', 'title')).toBe('Maple');
  });

  it('appends exactly one digit to one word when includeNumber is on', () => {
    for (let i = 0; i < 100; i += 1) {
      const words = generatePassphrase(options({ includeNumber: true })).split('-');
      const withDigit = words.filter((word) => /\d/.test(word));
      expect(withDigit).toHaveLength(1);
      expect(withDigit[0]).toMatch(/^[a-z]+\d$/);
      expect(WORDS.has(withDigit[0]?.slice(0, -1) ?? '')).toBe(true);
    }
  });

  it('generates batches', () => {
    expect(generatePassphrases(DEFAULT_PASSPHRASE_OPTIONS, 7)).toHaveLength(7);
  });
});

describe('passphraseEntropyBits', () => {
  it('is words × log2(wordlist size)', () => {
    expect(passphraseEntropyBits(options({ wordCount: 5 }), 1024)).toBe(50);
    expect(passphraseEntropyBits(options({ wordCount: 5 }))).toBeCloseTo(
      5 * Math.log2(WORDLIST.length),
      6,
    );
  });

  it('adds log2(10) + log2(words) when a number is included', () => {
    expect(passphraseEntropyBits(options({ wordCount: 4, includeNumber: true }), 1024)).toBeCloseTo(
      40 + Math.log2(10) + 2,
      6,
    );
  });

  it('ignores separator and casing', () => {
    const base = passphraseEntropyBits(options());
    expect(passphraseEntropyBits(options({ separator: '', casing: 'upper' }))).toBe(base);
  });
});

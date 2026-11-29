import { generateBatch } from './batch';
import { randomInt, randomItem } from './random';
import { WORDLIST } from './wordlist';

export const PASSPHRASE_WORDS = { min: 3, max: 10, default: 5 } as const;

export type PassphraseSeparator = '-' | '_' | '.' | ' ' | '';
export type PassphraseCasing = 'lower' | 'title' | 'upper';

export interface PassphraseOptions {
  wordCount: number;
  separator: PassphraseSeparator;
  casing: PassphraseCasing;
  /** Append one random digit (0–9) to one randomly chosen word. */
  includeNumber: boolean;
}

export const DEFAULT_PASSPHRASE_OPTIONS: PassphraseOptions = {
  wordCount: PASSPHRASE_WORDS.default,
  separator: '-',
  casing: 'lower',
  includeNumber: false,
};

export function applyCasing(word: string, casing: PassphraseCasing): string {
  switch (casing) {
    case 'lower':
      return word.toLowerCase();
    case 'upper':
      return word.toUpperCase();
    case 'title':
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  }
}

/**
 * Diceware-style passphrase: `wordCount` words drawn uniformly with replacement from the
 * wordlist, cased, optionally with a digit appended to one random word, then joined.
 */
export function generatePassphrase(
  options: PassphraseOptions,
  wordlist: readonly string[] = WORDLIST,
): string {
  if (!Number.isInteger(options.wordCount) || options.wordCount < 1) {
    throw new RangeError('generatePassphrase: wordCount must be a positive integer');
  }
  const words = Array.from({ length: options.wordCount }, () =>
    applyCasing(randomItem(wordlist), options.casing),
  );
  if (options.includeNumber) {
    const index = randomInt(words.length);
    words[index] = `${words[index] ?? ''}${randomInt(10)}`;
  }
  return words.join(options.separator);
}

export function generatePassphrases(options: PassphraseOptions, count: number): string[] {
  return generateBatch(count, () => generatePassphrase(options));
}

/**
 * `wordCount × log2(wordlist size)`, plus `log2(10) + log2(wordCount)` when a digit is added
 * (which digit, and which word carries it). Casing and separator are fixed choices: 0 bits.
 */
export function passphraseEntropyBits(
  options: PassphraseOptions,
  wordlistSize: number = WORDLIST.length,
): number {
  if (options.wordCount < 1 || wordlistSize < 2) return 0;
  const wordBits = options.wordCount * Math.log2(wordlistSize);
  const numberBits = options.includeNumber ? Math.log2(10) + Math.log2(options.wordCount) : 0;
  return wordBits + numberBits;
}

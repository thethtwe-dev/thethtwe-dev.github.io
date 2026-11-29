import { generateBatch } from './batch';
import { entropyBits } from './entropy';
import { randomItem, shuffleInPlace, toCodePoints } from './random';

export const PASSWORD_LENGTH = { min: 8, max: 128, default: 20 } as const;

export const CHARSET_KEYS = ['uppercase', 'lowercase', 'numbers', 'symbols'] as const;
export type CharsetKey = (typeof CHARSET_KEYS)[number];

export const CHARSETS: Readonly<Record<CharsetKey, string>> = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?',
};

/** Characters easily confused with each other in many fonts. */
export const AMBIGUOUS_CHARACTERS = '0Oo1lI|';

export interface PasswordOptions {
  length: number;
  charsets: Readonly<Record<CharsetKey, boolean>>;
  excludeAmbiguous: boolean;
  /** Include at least one character from each enabled (non-empty) set. */
  requireEachCharset: boolean;
  /** Extra characters to remove from every set (e.g. quotes or slashes). */
  excludeCharacters: string;
}

export const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  length: PASSWORD_LENGTH.default,
  charsets: { uppercase: true, lowercase: true, numbers: true, symbols: true },
  excludeAmbiguous: false,
  requireEachCharset: true,
  excludeCharacters: '',
};

export interface CharsetPlan {
  /** Enabled sets that still have characters after exclusions. */
  readonly sets: readonly { readonly key: CharsetKey; readonly chars: readonly string[] }[];
  /** Union of `sets`; passwords are drawn from this pool. */
  readonly pool: readonly string[];
  /** Enabled sets that exclusions emptied completely (skipped). */
  readonly emptied: readonly CharsetKey[];
}

/** Resolve the enabled character sets after ambiguous/custom exclusions. */
export function planCharsets(options: PasswordOptions): CharsetPlan {
  const excluded = new Set(
    toCodePoints(
      (options.excludeAmbiguous ? AMBIGUOUS_CHARACTERS : '') + options.excludeCharacters,
    ),
  );
  const sets: { key: CharsetKey; chars: string[] }[] = [];
  const emptied: CharsetKey[] = [];

  for (const key of CHARSET_KEYS) {
    if (!options.charsets[key]) continue;
    const chars = toCodePoints(CHARSETS[key]).filter((char) => !excluded.has(char));
    if (chars.length === 0) emptied.push(key);
    else sets.push({ key, chars });
  }

  return { sets, pool: sets.flatMap((set) => set.chars), emptied };
}

/** `length × log2(pool size)` — 0 when no characters are available. */
export function passwordEntropyBits(options: PasswordOptions): number {
  return entropyBits(planCharsets(options).pool.length, options.length);
}

/**
 * Generate one password. When `requireEachCharset` is on and the length allows it, one
 * character is drawn from every enabled set first; the rest come from the whole pool, then
 * the result is Fisher–Yates shuffled so the guaranteed characters land in random positions.
 *
 * @throws RangeError if the length is invalid or exclusions leave no characters.
 */
export function generatePassword(
  options: PasswordOptions,
  plan: CharsetPlan = planCharsets(options),
): string {
  if (!Number.isInteger(options.length) || options.length < 1 || options.length > 1024) {
    throw new RangeError('generatePassword: length must be an integer in [1, 1024]');
  }
  if (plan.pool.length === 0) {
    throw new RangeError('generatePassword: no characters available after exclusions');
  }

  const chars: string[] = [];
  if (options.requireEachCharset && options.length >= plan.sets.length) {
    for (const set of plan.sets) chars.push(randomItem(set.chars));
  }
  while (chars.length < options.length) chars.push(randomItem(plan.pool));
  return shuffleInPlace(chars).join('');
}

/** Generate a batch; returns `[]` when exclusions leave no characters. */
export function generatePasswords(options: PasswordOptions, count: number): string[] {
  const plan = planCharsets(options);
  if (plan.pool.length === 0) return [];
  return generateBatch(count, () => generatePassword(options, plan));
}

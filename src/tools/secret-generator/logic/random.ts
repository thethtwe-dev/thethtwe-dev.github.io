/**
 * Cryptographically secure randomness primitives — Web Crypto API only.
 *
 * Everything here is uniform: integer ranges use rejection sampling (never a bare `%`),
 * and shuffling is an unbiased Fisher–Yates driven by `randomInt`.
 */

const UINT32_RANGE = 2 ** 32;
/** Per-call limit of `crypto.getRandomValues` (bytes). */
const MAX_RANDOM_BYTES = 65_536;

/** `length` cryptographically secure random bytes. */
export function randomBytes(length: number): Uint8Array {
  if (!Number.isInteger(length) || length < 0 || length > MAX_RANDOM_BYTES) {
    throw new RangeError(`randomBytes: length must be an integer in [0, ${MAX_RANDOM_BYTES}]`);
  }
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

function randomUint32(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] ?? 0; // A length-1 array always has index 0.
}

/**
 * Uniform random integer in `[0, maxExclusive)`.
 *
 * Draws 32-bit values and rejects those at or above the largest multiple of `maxExclusive`
 * that fits in 2^32, so every result is equally likely (no modulo bias).
 */
export function randomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > UINT32_RANGE) {
    throw new RangeError('randomInt: maxExclusive must be an integer in [1, 2^32]');
  }
  const limit = UINT32_RANGE - (UINT32_RANGE % maxExclusive);
  let value = randomUint32();
  while (value >= limit) {
    value = randomUint32();
  }
  return value % maxExclusive;
}

/** Uniformly random element. `items` must be non-empty and must not contain `undefined`. */
export function randomItem<T>(items: readonly T[]): T {
  if (items.length === 0) {
    throw new RangeError('randomItem: cannot pick from an empty list');
  }
  const item = items[randomInt(items.length)];
  if (item === undefined) {
    throw new RangeError('randomItem: list contains undefined');
  }
  return item;
}

/**
 * Split text into Unicode code points. Intentional: alphabets here are ASCII, and exclusion
 * lists are matched per code point (grapheme clusters are irrelevant for that).
 */
export function toCodePoints(text: string): string[] {
  return Array.from(text);
}

/** String of `length` characters drawn uniformly (with replacement) from `alphabet`. */
export function randomString(alphabet: string | readonly string[], length: number): string {
  if (!Number.isInteger(length) || length < 0) {
    throw new RangeError('randomString: length must be a non-negative integer');
  }
  const symbols = typeof alphabet === 'string' ? toCodePoints(alphabet) : alphabet;
  return Array.from({ length }, () => randomItem(symbols)).join('');
}

/** Unbiased in-place Fisher–Yates (Durstenfeld) shuffle. Returns the same array. */
export function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    const a = items[i];
    const b = items[j];
    if (a === undefined || b === undefined) {
      throw new RangeError('shuffleInPlace: list contains undefined');
    }
    items[i] = b;
    items[j] = a;
  }
  return items;
}

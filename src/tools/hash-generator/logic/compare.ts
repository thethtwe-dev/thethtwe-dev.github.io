import { type Bytes, fromBase64, fromBase64Url, fromHex, toHex } from '@/utils/encoding';

/**
 * Constant-time equality: always inspects every byte of equal-length inputs. (Length is not
 * secret here — digests of a given algorithm have a fixed size.)
 */
export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return difference === 0;
}

/**
 * Interpret a pasted digest as candidate byte strings. Accepts hex (any case), Base64 and
 * Base64URL, plus common wrappers: `sha256sum` lines (`<digest>  <file>`), SRI strings
 * (`sha384-<base64>`) and `sha256:` prefixes. Returns `[]` when nothing parses.
 */
export function parseExpectedDigest(input: string): Bytes[] {
  const token = input.trim().split(/\s+/)[0] ?? '';
  const text = token.replace(/^sha-?(?:1|256|384|512)[-:=]/i, '');
  if (text === '') return [];

  const candidates: Bytes[] = [];
  for (const decode of [fromHex, fromBase64, fromBase64Url]) {
    try {
      const bytes = decode(text);
      if (bytes.length > 0) candidates.push(bytes);
    } catch {
      // Not in this encoding.
    }
  }
  // Deduplicate (e.g. strings valid in both Base64 alphabets).
  const seen = new Set<string>();
  return candidates.filter((bytes) => {
    const key = toHex(bytes);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** True when any interpretation of `expected` equals `actual`. */
export function matchesDigest(expected: string, actual: Uint8Array): boolean {
  let matched = false;
  for (const candidate of parseExpectedDigest(expected)) {
    // Compare every candidate (no early exit) to keep timing independent of the match.
    matched = timingSafeEqual(candidate, actual) || matched;
  }
  return matched;
}

/** Keys of `digests` whose value matches `expected`, in the given order. */
export function findMatches<K extends string>(
  expected: string,
  digests: Readonly<Record<K, Uint8Array>>,
  order: readonly K[],
): K[] {
  return order.filter((key) => matchesDigest(expected, digests[key]));
}

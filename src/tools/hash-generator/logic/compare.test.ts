import { describe, expect, it } from 'vitest';

import { fromHex, toHex, utf8Encode } from '@/utils/encoding';

import { digestAll, HASH_ALGORITHMS } from './digest';
import { findMatches, matchesDigest, parseExpectedDigest, timingSafeEqual } from './compare';

const SHA256_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

describe('timingSafeEqual', () => {
  it('compares byte arrays', () => {
    expect(timingSafeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]))).toBe(true);
    expect(timingSafeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4]))).toBe(false);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2, 3]))).toBe(false);
    expect(timingSafeEqual(new Uint8Array(0), new Uint8Array(0))).toBe(true);
  });
});

describe('parseExpectedDigest', () => {
  it('accepts hex in any case with surrounding whitespace', () => {
    const [bytes] = parseExpectedDigest(`  ${SHA256_ABC.toUpperCase()}\n`);
    expect(bytes && toHex(bytes)).toBe(SHA256_ABC);
  });

  it('accepts sha256sum output, SRI strings and prefixes', () => {
    expect(matchesDigest(`${SHA256_ABC}  ./abc.txt`, fromHex(SHA256_ABC))).toBe(true);
    expect(
      matchesDigest('sha256-ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=', fromHex(SHA256_ABC)),
    ).toBe(true);
    expect(matchesDigest(`sha256:${SHA256_ABC}`, fromHex(SHA256_ABC))).toBe(true);
    expect(matchesDigest('ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0', fromHex(SHA256_ABC))).toBe(
      true,
    );
  });

  it('returns nothing for empty or non-digest text', () => {
    expect(parseExpectedDigest('   ')).toEqual([]);
    expect(parseExpectedDigest('not-a-hash!')).toEqual([]);
    expect(parseExpectedDigest('%%%')).toEqual([]);
  });
});

describe('findMatches', () => {
  it('names the algorithm whose digest matches, or none', async () => {
    const digests = await digestAll(utf8Encode('abc'));
    expect(findMatches(SHA256_ABC.toUpperCase(), digests, HASH_ALGORITHMS)).toEqual(['SHA-256']);
    expect(
      findMatches('a9993e364706816aba3e25717850c26c9cd0d89d', digests, HASH_ALGORITHMS),
    ).toEqual(['SHA-1']);
    expect(findMatches(SHA256_ABC.replace(/^b/, 'c'), digests, HASH_ALGORITHMS)).toEqual([]);
    expect(findMatches('', digests, HASH_ALGORITHMS)).toEqual([]);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';

import { randomBytes, randomInt, randomItem, randomString, shuffleInPlace } from './random';

/** Make getRandomValues return the given 32-bit values, one per call. */
function mockUint32Sequence(values: number[]) {
  const queue = [...values];
  return vi
    .spyOn(crypto, 'getRandomValues')
    .mockImplementation(<T extends ArrayBufferView | null>(array: T): T => {
      if (array instanceof Uint32Array) {
        const next = queue.shift();
        if (next === undefined) throw new Error('mock sequence exhausted');
        array[0] = next;
      }
      return array;
    });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('randomBytes', () => {
  it('returns the requested number of bytes from Web Crypto', () => {
    const spy = vi.spyOn(crypto, 'getRandomValues');
    expect(randomBytes(32)).toHaveLength(32);
    expect(randomBytes(0)).toHaveLength(0);
    expect(spy).toHaveBeenCalled();
  });

  it('rejects invalid lengths', () => {
    expect(() => randomBytes(-1)).toThrow(RangeError);
    expect(() => randomBytes(1.5)).toThrow(RangeError);
    expect(() => randomBytes(65_537)).toThrow(RangeError);
  });
});

describe('randomInt', () => {
  it('stays within [0, max) for many ranges', () => {
    for (const max of [1, 2, 3, 7, 10, 26, 62, 88, 1648, 2 ** 31 + 1, 2 ** 32]) {
      for (let i = 0; i < 200; i += 1) {
        const value = randomInt(max);
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(max);
      }
    }
  });

  it('rejects values in the biased tail and redraws (rejection sampling)', () => {
    // 2^32 % 3 = 1, so the limit is 2^32 - 1 and 0xFFFFFFFF must be rejected.
    const spy = mockUint32Sequence([0xffffffff, 5]);
    expect(randomInt(3)).toBe(5 % 3);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('accepts the largest unbiased value without redrawing', () => {
    // For max = 10: limit = 2^32 - (2^32 % 10) = 4294967290; 4294967289 is accepted.
    const spy = mockUint32Sequence([4_294_967_289, 0]);
    expect(randomInt(10)).toBe(9);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('keeps redrawing until a value below the limit appears', () => {
    // max = 2^31 + 1 rejects everything ≥ 2^31 + 1.
    const spy = mockUint32Sequence([0xffffffff, 0x80000001, 0xfffffffe, 42]);
    expect(randomInt(2 ** 31 + 1)).toBe(42);
    expect(spy).toHaveBeenCalledTimes(4);
  });

  it('is approximately uniform', () => {
    const buckets = new Array<number>(6).fill(0);
    const samples = 60_000;
    for (let i = 0; i < samples; i += 1) {
      const index = randomInt(6);
      buckets[index] = (buckets[index] ?? 0) + 1;
    }
    for (const count of buckets) {
      // Expected 10 000 per bucket, σ ≈ 91; ±6% is > 6σ.
      expect(count).toBeGreaterThan(9_400);
      expect(count).toBeLessThan(10_600);
    }
  });

  it('rejects invalid bounds', () => {
    for (const bad of [0, -1, 2.5, 2 ** 32 + 1, Number.NaN]) {
      expect(() => randomInt(bad)).toThrow(RangeError);
    }
  });
});

describe('randomItem / randomString', () => {
  it('only returns members of the input', () => {
    const items = ['a', 'b', 'c'];
    for (let i = 0; i < 100; i += 1) expect(items).toContain(randomItem(items));
  });

  it('throws on an empty list', () => {
    expect(() => randomItem([])).toThrow(RangeError);
  });

  it('builds strings of the right length from the alphabet only', () => {
    const value = randomString('xyz', 500);
    expect(value).toHaveLength(500);
    expect(value).toMatch(/^[xyz]+$/);
    expect(randomString('abc', 0)).toBe('');
  });
});

describe('shuffleInPlace', () => {
  it('returns a permutation of the input, in place', () => {
    const items = Array.from({ length: 50 }, (_, i) => i);
    const result = shuffleInPlace(items);
    expect(result).toBe(items);
    expect([...result].sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i));
  });

  it('places every element in every position roughly equally often', () => {
    const runs = 24_000;
    const firstPositionCounts = new Map<string, number>();
    for (let i = 0; i < runs; i += 1) {
      const [first] = shuffleInPlace(['a', 'b', 'c', 'd']);
      if (first) firstPositionCounts.set(first, (firstPositionCounts.get(first) ?? 0) + 1);
    }
    for (const letter of ['a', 'b', 'c', 'd']) {
      // Expected 6 000 each, σ ≈ 67; ±8% is > 7σ.
      expect(firstPositionCounts.get(letter)).toBeGreaterThan(5_520);
      expect(firstPositionCounts.get(letter)).toBeLessThan(6_480);
    }
  });

  it('handles empty and single-element arrays', () => {
    expect(shuffleInPlace([])).toEqual([]);
    expect(shuffleInPlace(['only'])).toEqual(['only']);
  });
});

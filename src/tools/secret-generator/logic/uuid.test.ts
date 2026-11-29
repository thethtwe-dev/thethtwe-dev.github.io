import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  buildUuidV7,
  createUuidV7Generator,
  formatUuid,
  UUID_PATTERN,
  uuidV4,
  uuidV7,
  uuidV7Timestamp,
} from './uuid';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Version nibble and the two variant bits (RFC 9562 §4.1–4.2). */
function versionAndVariant(uuid: string) {
  const hex = uuid.replace(/-/g, '');
  return {
    version: Number.parseInt(hex.charAt(12), 16),
    variantBits: Number.parseInt(hex.charAt(16), 16) >> 2,
  };
}

describe('uuidV4', () => {
  it('has version 4 and variant 10', () => {
    for (let i = 0; i < 200; i += 1) {
      const uuid = uuidV4();
      expect(uuid).toMatch(UUID_PATTERN);
      expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(versionAndVariant(uuid)).toEqual({ version: 4, variantBits: 0b10 });
    }
  });

  it('is unique', () => {
    expect(new Set(Array.from({ length: 1000 }, uuidV4)).size).toBe(1000);
  });
});

describe('uuidV7', () => {
  it('has version 7, variant 10 and the 48-bit timestamp', () => {
    const now = 1_764_400_000_123;
    const uuid = createUuidV7Generator(() => now)();
    expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(versionAndVariant(uuid)).toEqual({ version: 7, variantBits: 0b10 });
    expect(uuidV7Timestamp(uuid)).toBe(now);
  });

  it('lays out timestamp, version, variant and 74 random bits exactly', () => {
    expect(buildUuidV7(0, 0n)).toBe('00000000-0000-7000-8000-000000000000');
    expect(buildUuidV7(2 ** 48 - 1, (1n << 74n) - 1n)).toBe('ffffffff-ffff-7fff-bfff-ffffffffffff');
    // RFC 9562 Appendix A.6 test vector timestamp: 0x017F22E279B0 = 1645557742000.
    expect(buildUuidV7(1_645_557_742_000, 0n).slice(0, 13)).toBe('017f22e2-79b0');
    expect(() => buildUuidV7(-1, 0n)).toThrow(RangeError);
    expect(() => buildUuidV7(0, 1n << 74n)).toThrow(RangeError);
  });

  it('is strictly increasing within the same millisecond', () => {
    const next = createUuidV7Generator(() => 1_700_000_000_000);
    const ids = Array.from({ length: 1000 }, next);
    for (let i = 1; i < ids.length; i += 1) {
      expect((ids[i] ?? '') > (ids[i - 1] ?? '')).toBe(true);
      expect(uuidV7Timestamp(ids[i] ?? '')).toBe(1_700_000_000_000);
    }
  });

  it('orders by timestamp as time advances', () => {
    let clock = 1_700_000_000_000;
    const next = createUuidV7Generator(() => (clock += 7));
    const ids = Array.from({ length: 100 }, next);
    expect([...ids].sort()).toEqual(ids);
    const timestamps = ids.map(uuidV7Timestamp);
    expect(timestamps).toEqual([...timestamps].sort((a, b) => a - b));
  });

  it('stays monotonic when the clock moves backwards', () => {
    const times = [1_700_000_000_500, 1_700_000_000_100, 1_700_000_000_000];
    const next = createUuidV7Generator(() => times.shift() ?? 0);
    const ids = [next(), next(), next()];
    expect([...ids].sort()).toEqual(ids);
    expect(new Set(ids).size).toBe(3);
  });

  it('borrows the next millisecond when the random field overflows', () => {
    vi.spyOn(crypto, 'getRandomValues').mockImplementation(
      <T extends ArrayBufferView | null>(array: T): T => {
        if (array instanceof Uint8Array) array.fill(0xff); // random field = 2^74 − 1
        if (array instanceof Uint32Array) array[0] = 0;
        return array;
      },
    );
    const next = createUuidV7Generator(() => 1_000);
    const first = next();
    const second = next();
    expect(uuidV7Timestamp(first)).toBe(1_000);
    expect(uuidV7Timestamp(second)).toBe(1_001);
    expect(second > first).toBe(true);
  });

  it('shared generator produces valid, unique v7 UUIDs', () => {
    const ids = Array.from({ length: 50 }, uuidV7);
    expect(new Set(ids).size).toBe(50);
    expect([...ids].sort()).toEqual(ids);
  });
});

describe('formatUuid', () => {
  it('requires 16 bytes', () => {
    expect(() => formatUuid(new Uint8Array(15))).toThrow(RangeError);
  });
});

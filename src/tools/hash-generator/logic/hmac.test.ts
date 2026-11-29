import { describe, expect, it } from 'vitest';

import { toHex, utf8Encode } from '@/utils/encoding';

import { matchesDigest } from './compare';
import { computeHmac } from './hmac';

// RFC 4231 §4.3, test case 2.
const KEY = utf8Encode('Jefe');
const MESSAGE = utf8Encode('what do ya want for nothing?');
const EXPECTED = {
  'HMAC-SHA256': '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
  'HMAC-SHA384':
    'af45d2e376484031617f78d2b58a6b1b9c7ef464f5a01b47e42ec3736322445e8e2240ca5e69e2c78b3239ecfab21649',
  'HMAC-SHA512':
    '164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737',
} as const;

describe('computeHmac', () => {
  it('matches RFC 4231 test case 2 for SHA-256/384/512', async () => {
    for (const [algorithm, hex] of Object.entries(EXPECTED)) {
      const mac = await computeHmac(algorithm as keyof typeof EXPECTED, KEY, MESSAGE);
      expect(toHex(mac)).toBe(hex);
      expect(matchesDigest(hex.toUpperCase(), mac)).toBe(true);
    }
  });

  it('changes when the key or message changes', async () => {
    const base = toHex(await computeHmac('HMAC-SHA256', KEY, MESSAGE));
    expect(toHex(await computeHmac('HMAC-SHA256', utf8Encode('Jeff'), MESSAGE))).not.toBe(base);
    expect(toHex(await computeHmac('HMAC-SHA256', KEY, utf8Encode('what do ya want?')))).not.toBe(
      base,
    );
  });

  it('rejects an empty key', async () => {
    await expect(computeHmac('HMAC-SHA256', new Uint8Array(0), MESSAGE)).rejects.toThrow(
      RangeError,
    );
  });
});

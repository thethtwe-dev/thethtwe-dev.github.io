import { describe, expect, it } from 'vitest';

import { toHex, utf8Encode } from '@/utils/encoding';

import { DIGEST_BITS, digestAll, HASH_ALGORITHMS } from './digest';
import { encodeDigest } from './output';

// FIPS 180 known answers.
const ABC = {
  'SHA-1': 'a9993e364706816aba3e25717850c26c9cd0d89d',
  'SHA-256': 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  'SHA-384':
    'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
  'SHA-512':
    'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
};

describe('digestAll', () => {
  it('matches the FIPS 180 "abc" vectors for every algorithm', async () => {
    const digests = await digestAll(utf8Encode('abc'));
    for (const algorithm of HASH_ALGORITHMS) {
      expect(toHex(digests[algorithm])).toBe(ABC[algorithm]);
      expect(digests[algorithm]).toHaveLength(DIGEST_BITS[algorithm] / 8);
    }
  });

  it('hashes empty input and multi-byte UTF-8', async () => {
    const empty = await digestAll(new Uint8Array(0));
    expect(toHex(empty['SHA-256'])).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    const unicode = await digestAll(utf8Encode('héllo 🔐'));
    expect(toHex(unicode['SHA-256'])).not.toBe(toHex(empty['SHA-256']));
  });

  it('hashes file contents read via arrayBuffer()', async () => {
    const file = new File(['abc'], 'abc.txt', { type: 'text/plain' });
    const digests = await digestAll(await file.arrayBuffer());
    expect(toHex(digests['SHA-256'])).toBe(ABC['SHA-256']);
  });
});

describe('encodeDigest', () => {
  it('encodes in hex (lower/upper), Base64 and Base64URL', async () => {
    const { 'SHA-256': digest } = await digestAll(utf8Encode('abc'));
    expect(encodeDigest(digest, 'hex')).toBe(ABC['SHA-256']);
    expect(encodeDigest(digest, 'hex-upper')).toBe(ABC['SHA-256'].toUpperCase());
    expect(encodeDigest(digest, 'base64')).toBe('ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=');
    expect(encodeDigest(digest, 'base64url')).toBe('ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0');
  });
});

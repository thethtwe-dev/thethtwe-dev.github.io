import { describe, expect, it } from 'vitest';

import {
  BASE62_ALPHABET,
  base62Length,
  encodeBytes,
  encodedLength,
  toBase62,
  toBase64Url,
  toHex,
} from './encoding';

const bytes = (...values: number[]) => new Uint8Array(values);

describe('toHex', () => {
  it('encodes lowercase, zero-padded', () => {
    expect(toHex(bytes(0x00, 0x0f, 0xab, 0xff))).toBe('000fabff');
    expect(toHex(bytes())).toBe('');
  });
});

describe('toBase64Url', () => {
  it('uses the URL-safe alphabet without padding', () => {
    expect(toBase64Url(bytes(0xfb, 0xff))).toBe('-_8');
    expect(toBase64Url(new TextEncoder().encode('hello'))).toBe('aGVsbG8');
    expect(toBase64Url(bytes())).toBe('');
  });
});

describe('toBase62', () => {
  it('encodes known values with fixed-width zero padding', () => {
    expect(BASE62_ALPHABET).toHaveLength(62);
    expect(toBase62(bytes(0xff))).toBe('47'); // 255 = 4·62 + 7
    expect(toBase62(bytes(0x00))).toBe('00');
    expect(toBase62(bytes(0x00, 0x3d))).toBe('00z'); // 61 → 'z'
  });

  it('produces a constant length per byte count', () => {
    expect(toBase62(new Uint8Array(32))).toBe('0'.repeat(43));
    expect(toBase62(new Uint8Array(32).fill(0xff))).toHaveLength(43);
    expect(toBase62(new Uint8Array(32).fill(0xff))).toMatch(/^[0-9A-Za-z]{43}$/);
  });

  it('is injective for distinct inputs', () => {
    expect(toBase62(bytes(1, 0))).not.toBe(toBase62(bytes(0, 1)));
  });
});

describe('encodedLength', () => {
  it.each([
    [16, 22, 22, 32],
    [24, 33, 32, 48],
    [32, 43, 43, 64],
    [48, 65, 64, 96],
    [64, 86, 86, 128],
  ])('%i bytes → base62 %i, base64url %i, hex %i', (byteLength, b62, b64, hex) => {
    expect(base62Length(byteLength)).toBe(b62);
    expect(encodedLength(byteLength, 'base62')).toBe(b62);
    expect(encodedLength(byteLength, 'base64url')).toBe(b64);
    expect(encodedLength(byteLength, 'hex')).toBe(hex);

    const input = new Uint8Array(byteLength).fill(0xa5);
    expect(encodeBytes(input, 'base62')).toHaveLength(b62);
    expect(encodeBytes(input, 'base64url')).toHaveLength(b64);
    expect(encodeBytes(input, 'hex')).toHaveLength(hex);
  });
});

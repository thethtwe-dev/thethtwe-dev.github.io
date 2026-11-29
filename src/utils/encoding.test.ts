import { describe, expect, it } from 'vitest';

import {
  decodeBytes,
  fromBase64,
  fromBase64Url,
  fromHex,
  toBase64,
  toBase64Url,
  toHex,
  tryDecodeBytes,
  utf8Decode,
  utf8Encode,
} from './encoding';

const bytes = (...values: number[]) => new Uint8Array(values);

describe('hex', () => {
  it('encodes lowercase by default, uppercase on request, zero-padded', () => {
    expect(toHex(bytes(0x00, 0x0f, 0xab, 0xff))).toBe('000fabff');
    expect(toHex(bytes(0xab, 0x0c), { uppercase: true })).toBe('AB0C');
    expect(toHex(bytes())).toBe('');
  });

  it('decodes case-insensitively and round-trips', () => {
    expect(fromHex('000FabFF')).toEqual(bytes(0x00, 0x0f, 0xab, 0xff));
    const random = crypto.getRandomValues(new Uint8Array(64));
    expect(fromHex(toHex(random))).toEqual(random);
  });

  it('rejects odd length and non-hex characters', () => {
    expect(() => fromHex('abc')).toThrow(/even number/);
    expect(() => fromHex('zz')).toThrow(/0-9 and a-f/);
  });
});

describe('Base64 / Base64URL', () => {
  it('encodes known vectors (RFC 4648 §10)', () => {
    const vectors: [string, string][] = [
      ['', ''],
      ['f', 'Zg=='],
      ['fo', 'Zm8='],
      ['foo', 'Zm9v'],
      ['foobar', 'Zm9vYmFy'],
    ];
    for (const [text, encoded] of vectors) {
      expect(toBase64(utf8Encode(text))).toBe(encoded);
      expect(toBase64Url(utf8Encode(text))).toBe(encoded.replace(/=+$/, ''));
    }
  });

  it('uses the URL-safe alphabet without padding', () => {
    expect(toBase64(bytes(0xfb, 0xff))).toBe('+/8=');
    expect(toBase64Url(bytes(0xfb, 0xff))).toBe('-_8');
  });

  it('decodes with or without padding and round-trips', () => {
    expect(fromBase64('+/8=')).toEqual(bytes(0xfb, 0xff));
    expect(fromBase64('+/8')).toEqual(bytes(0xfb, 0xff));
    expect(fromBase64Url('-_8')).toEqual(bytes(0xfb, 0xff));
    expect(fromBase64Url('-_8=')).toEqual(bytes(0xfb, 0xff));
    const random = crypto.getRandomValues(new Uint8Array(97));
    expect(fromBase64(toBase64(random))).toEqual(random);
    expect(fromBase64Url(toBase64Url(random))).toEqual(random);
  });

  it('rejects the other alphabet, junk characters and impossible lengths', () => {
    expect(() => fromBase64Url('+/8')).toThrow(/invalid characters/);
    expect(() => fromBase64('-_8')).toThrow(/invalid characters/);
    expect(() => fromBase64('ab$c')).toThrow(/invalid characters/);
    expect(() => fromBase64Url('abcde')).toThrow(/invalid length/);
  });
});

describe('UTF-8', () => {
  it('round-trips multi-byte text', () => {
    const text = 'héllo — 世界 🔐';
    expect(utf8Decode(utf8Encode(text))).toBe(text);
  });

  it('rejects malformed sequences', () => {
    expect(() => utf8Decode(bytes(0xc3, 0x28))).toThrow(SyntaxError);
  });
});

describe('decodeBytes', () => {
  it('decodes each supported format, trimming whitespace for binary formats', () => {
    // TextEncoder output can come from another realm in jsdom; compare plain arrays.
    expect(Array.from(decodeBytes('hi', 'utf8'))).toEqual([0x68, 0x69]);
    expect(decodeBytes(' 6869 \n', 'hex')).toEqual(bytes(0x68, 0x69));
    expect(decodeBytes('aGk=', 'base64')).toEqual(bytes(0x68, 0x69));
    expect(decodeBytes('aGk', 'base64url')).toEqual(bytes(0x68, 0x69));
    // UTF-8 text is taken literally, including spaces.
    expect(Array.from(decodeBytes(' a ', 'utf8'))).toEqual([0x20, 0x61, 0x20]);
  });
});

describe('tryDecodeBytes', () => {
  it('returns bytes or a readable error', () => {
    expect(tryDecodeBytes('6869', 'hex')).toMatchObject({ ok: true });
    expect(tryDecodeBytes('zz', 'hex')).toEqual({
      ok: false,
      error: 'Hex may only contain 0-9 and a-f.',
    });
  });
});

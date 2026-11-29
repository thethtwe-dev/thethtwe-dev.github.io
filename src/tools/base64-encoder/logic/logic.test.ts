import { describe, expect, it } from 'vitest';

import { utf8Decode, utf8Encode } from '@/utils/encoding';

import {
  buildDataUri,
  bytesAsText,
  decodeBase64Input,
  decodedFileName,
  encodeBytes,
  encodeText,
  previewImageType,
  sniffType,
  textStats,
  wrapLines,
} from './base64';
import { decodeUrl, encodeUrl, parseQueryParams } from './url';

const BURMESE = 'မင်္ဂလာပါ 🇲🇲 café';

function decodedText(input: string, variant: 'standard' | 'url' = 'standard'): string {
  const result = decodeBase64Input(input, variant);
  if (!result.ok) throw new Error(result.error);
  return utf8Decode(result.bytes);
}

describe('Base64 encoding', () => {
  it('encodes UTF-8 text (Burmese, emoji) and round-trips', () => {
    const standard = encodeText(BURMESE, 'standard');
    expect(decodedText(standard)).toBe(BURMESE);
    expect(encodeText('hello?>', 'standard')).toBe('aGVsbG8/Pg==');
    expect(encodeText('hello?>', 'url')).toBe('aGVsbG8_Pg');
    expect(decodedText('aGVsbG8_Pg', 'url')).toBe('hello?>');
  });

  it('wraps lines at 64 (PEM) or 76 (MIME) characters and ignores whitespace when decoding', () => {
    const encoded = encodeBytes(new Uint8Array(100).fill(7), 'standard', 64);
    // 100 bytes → 136 Base64 characters → lines of 64, 64 and 8.
    expect(encoded.split('\n').map((line) => line.length)).toEqual([64, 64, 8]);
    expect(wrapLines('abcdef', 0)).toBe('abcdef');
    expect(decodeBase64Input(` ${encoded}\r\n`, 'standard')).toMatchObject({ ok: true });
    expect(encodeBytes(new Uint8Array(100), 'standard', 76).split('\n')[0]).toHaveLength(76);
  });

  it('explains malformed input, including variant mix-ups', () => {
    expect(decodeBase64Input('aGVsbG8_Pg', 'standard')).toEqual({
      ok: false,
      error: 'This looks like Base64URL (it uses - and _). Switch the variant.',
    });
    expect(decodeBase64Input('aGVsbG8/Pg==', 'url')).toEqual({
      ok: false,
      error: 'This looks like standard Base64 (it uses + and /). Switch the variant.',
    });
    expect(decodeBase64Input('ab=c', 'standard')).toEqual({
      ok: false,
      error: 'Padding (=) may only appear at the end.',
    });
    expect(decodeBase64Input('abcde', 'standard')).toMatchObject({ ok: false, error: /length/ });
    expect(decodeBase64Input('ab$c', 'standard')).toMatchObject({
      ok: false,
      error: /invalid characters/,
    });
  });

  it('decodes data URIs (base64 and percent-encoded) and keeps their MIME type', () => {
    const uri = buildDataUri('image/png', 'iVBORw0KGgo=');
    expect(uri).toBe('data:image/png;base64,iVBORw0KGgo=');
    const png = decodeBase64Input(uri, 'standard');
    expect(png).toMatchObject({ ok: true, mime: 'image/png' });
    expect(decodeBase64Input('data:,Hello%20world', 'url')).toMatchObject({
      ok: true,
      mime: 'text/plain',
    });
    expect(decodedText('data:text/plain;charset=utf-8,Hello%20world')).toBe('Hello world');
    expect(buildDataUri('', 'AA==')).toBe('data:application/octet-stream;base64,AA==');
  });
});

describe('decoded bytes', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const svg = utf8Encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

  it('tells text from binary', () => {
    expect(bytesAsText(utf8Encode(BURMESE))).toBe(BURMESE);
    expect(bytesAsText(new Uint8Array([0xff, 0xfe]))).toBeNull();
    expect(bytesAsText(new Uint8Array([0x41, 0x00]))).toBeNull();
  });

  it('sniffs types from magic bytes and only previews real raster images', () => {
    expect(sniffType(png)).toEqual({ mime: 'image/png', extension: 'png' });
    expect(sniffType(utf8Encode('%PDF-1.7'))).toEqual({
      mime: 'application/pdf',
      extension: 'pdf',
    });
    expect(previewImageType(png)).toBe('image/png');
    expect(previewImageType(svg)).toBeNull(); // never rendered, even if declared as an image
  });

  it('names downloads from the signature, then the MIME type, then text/binary', () => {
    expect(decodedFileName(png, null)).toBe('decoded.png');
    expect(decodedFileName(utf8Encode('{}'), 'application/json')).toBe('decoded.json');
    expect(decodedFileName(utf8Encode('hi'), null)).toBe('decoded.txt');
    expect(decodedFileName(new Uint8Array([0, 1, 2]), null)).toBe('decoded.bin');
  });

  it('counts characters and UTF-8 bytes', () => {
    expect(textStats('မ😀a')).toEqual({ characters: 3, bytes: 3 + 4 + 1 });
  });
});

describe('URL encoding', () => {
  it('encodes components and full URLs, optionally with + for spaces', () => {
    expect(encodeUrl('a b&c=d/é', 'component', false)).toEqual({
      ok: true,
      text: 'a%20b%26c%3Dd%2F%C3%A9',
    });
    expect(encodeUrl('a b', 'component', true)).toEqual({ ok: true, text: 'a+b' });
    expect(encodeUrl('https://x.test/a b?q=1&r=é#top', 'full', true)).toEqual({
      ok: true,
      text: 'https://x.test/a%20b?q=1&r=%C3%A9#top',
    });
    expect(encodeUrl('bad \ud800', 'component', false)).toMatchObject({ ok: false });
  });

  it('decodes, treating + as a space when asked, and explains malformed input', () => {
    expect(decodeUrl('hello%20world+again', 'component', true)).toEqual({
      ok: true,
      text: 'hello world again',
    });
    expect(decodeUrl('a+b', 'component', false)).toEqual({ ok: true, text: 'a+b' });
    expect(decodeUrl('%E1%80%99', 'component', false)).toEqual({ ok: true, text: 'မ' });
    expect(decodeUrl('a%2Fb', 'full', false)).toEqual({ ok: true, text: 'a%2Fb' });
    expect(decodeUrl('100%', 'component', false)).toEqual({
      ok: false,
      error: '“%” at position 4 isn’t followed by two hex digits (write a literal % as %25).',
    });
    expect(decodeUrl('ok %C3', 'component', false)).toEqual({
      ok: false,
      error: 'The bytes %C3 at position 4 aren’t valid UTF-8.',
    });
  });

  it('extracts query parameters from URLs and query strings', () => {
    expect(
      parseQueryParams('https://x.test/search?q=hello%20world&lang=my&lang=en#results'),
    ).toEqual([
      { key: 'q', value: 'hello world' },
      { key: 'lang', value: 'my' },
      { key: 'lang', value: 'en' },
    ]);
    expect(parseQueryParams('?a=1&b=hello+there&flag')).toEqual([
      { key: 'a', value: '1' },
      { key: 'b', value: 'hello there' },
      { key: 'flag', value: '' },
    ]);
    expect(parseQueryParams('a=1&b=2')).toHaveLength(2);
    expect(parseQueryParams('just some text = maybe')).toBeNull();
    expect(parseQueryParams('https://x.test/path')).toBeNull();
  });
});

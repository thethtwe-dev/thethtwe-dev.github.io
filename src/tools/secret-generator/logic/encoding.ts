/** Byte → text encodings for secrets. Pure functions, no randomness. */

export type SecretEncoding = 'base62' | 'base64url' | 'hex';

export const BASE62_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/** Lowercase hexadecimal, two characters per byte. */
export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** RFC 4648 §5 URL-safe Base64 without padding. */
export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Fixed Base62 length for `byteLength` bytes: ⌈8·n / log2(62)⌉. */
export function base62Length(byteLength: number): number {
  return Math.ceil((byteLength * 8) / Math.log2(62));
}

/**
 * Base62 (`0-9A-Za-z`) of the bytes read as one big-endian integer, left-padded with `0`
 * to a fixed length so every output for a given byte length is the same size.
 * Lossless: all 2^(8n) inputs map to distinct strings.
 */
export function toBase62(bytes: Uint8Array): string {
  let value = 0n;
  for (const byte of bytes) value = (value << 8n) | BigInt(byte);
  let encoded = '';
  while (value > 0n) {
    encoded = BASE62_ALPHABET.charAt(Number(value % 62n)) + encoded;
    value /= 62n;
  }
  return encoded.padStart(base62Length(bytes.length), '0');
}

export function encodeBytes(bytes: Uint8Array, encoding: SecretEncoding): string {
  switch (encoding) {
    case 'base62':
      return toBase62(bytes);
    case 'base64url':
      return toBase64Url(bytes);
    case 'hex':
      return toHex(bytes);
  }
}

/** Output length (characters) of `encodeBytes` for `byteLength` bytes. */
export function encodedLength(byteLength: number, encoding: SecretEncoding): number {
  switch (encoding) {
    case 'base62':
      return base62Length(byteLength);
    case 'base64url':
      return Math.ceil((byteLength * 4) / 3);
    case 'hex':
      return byteLength * 2;
  }
}

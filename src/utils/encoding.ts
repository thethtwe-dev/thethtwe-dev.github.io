/**
 * Byte ↔ text encodings shared by tools (hex, Base64, Base64URL, UTF-8).
 * Pure and framework-free. Decoders are strict and throw `SyntaxError` with a readable message.
 *
 * Returned byte arrays are `Uint8Array<ArrayBuffer>` so they can be passed straight to
 * `crypto.subtle`.
 */

export type Bytes = Uint8Array<ArrayBuffer>;

/** Text formats a user can paste key material or digests in. */
export type ByteFormat = 'utf8' | 'base64url' | 'base64' | 'hex';

export const BYTE_FORMAT_LABELS: Readonly<Record<ByteFormat, string>> = {
  utf8: 'UTF-8 text',
  base64url: 'Base64URL',
  base64: 'Base64',
  hex: 'Hex',
};

const utf8Encoder = new TextEncoder();

export function utf8Encode(text: string): Bytes {
  return utf8Encoder.encode(text);
}

/** Strict UTF-8 decode. @throws SyntaxError on malformed byte sequences. */
export function utf8Decode(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new SyntaxError('Bytes are not valid UTF-8.');
  }
}

export function toHex(bytes: Uint8Array, { uppercase = false } = {}): string {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return uppercase ? hex.toUpperCase() : hex;
}

/** Case-insensitive hex decode. @throws SyntaxError on odd length or non-hex characters. */
export function fromHex(hex: string): Bytes {
  if (!/^[0-9a-fA-F]*$/.test(hex)) throw new SyntaxError('Hex may only contain 0-9 and a-f.');
  if (hex.length % 2 !== 0) throw new SyntaxError('Hex must have an even number of digits.');
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function bytesToBinary(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return binary;
}

function binaryToBytes(binary: string): Bytes {
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** RFC 4648 §4 standard Base64, padded. */
export function toBase64(bytes: Uint8Array): string {
  return btoa(bytesToBinary(bytes));
}

/** RFC 4648 §5 URL-safe Base64 without padding. */
export function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Body(body: string, alphabet: RegExp, label: string): Bytes {
  if (!alphabet.test(body)) throw new SyntaxError(`${label} contains invalid characters.`);
  if (body.length % 4 === 1) throw new SyntaxError(`${label} has an invalid length.`);
  const standard = body.replace(/-/g, '+').replace(/_/g, '/');
  return binaryToBytes(atob(standard + '='.repeat((4 - (standard.length % 4)) % 4)));
}

/** Standard Base64; padding optional. @throws SyntaxError when malformed. */
export function fromBase64(text: string): Bytes {
  const body = text.replace(/={1,2}$/, '');
  return decodeBase64Body(body, /^[A-Za-z0-9+/]*$/, 'Base64');
}

/** URL-safe Base64; padding optional. @throws SyntaxError when malformed. */
export function fromBase64Url(text: string): Bytes {
  const body = text.replace(/={1,2}$/, '');
  return decodeBase64Body(body, /^[A-Za-z0-9_-]*$/, 'Base64URL');
}

/** Decode user-supplied text in the given format (surrounding whitespace is ignored). */
export function decodeBytes(text: string, format: ByteFormat): Bytes {
  switch (format) {
    case 'utf8':
      return utf8Encode(text);
    case 'hex':
      return fromHex(text.trim());
    case 'base64':
      return fromBase64(text.trim());
    case 'base64url':
      return fromBase64Url(text.trim());
  }
}

export type DecodeBytesResult = { ok: true; bytes: Bytes } | { ok: false; error: string };

/** `decodeBytes` that returns a readable error instead of throwing (for live form input). */
export function tryDecodeBytes(text: string, format: ByteFormat): DecodeBytesResult {
  try {
    return { ok: true, bytes: decodeBytes(text, format) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid input.' };
  }
}

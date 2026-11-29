import {
  type Bytes,
  fromBase64,
  fromBase64Url,
  toBase64,
  toBase64Url,
  utf8Decode,
  utf8Encode,
} from '@/utils/encoding';

export type Variant = 'standard' | 'url';
/** Line length for wrapped output: none, PEM (64) or MIME (76). */
export type Wrap = 0 | 64 | 76;

export const MAX_FILE_BYTES = 20 * 1024 ** 2;

/** Insert a line break every `width` characters (0 = no wrapping). */
export function wrapLines(text: string, width: Wrap): string {
  if (width === 0 || text.length <= width) return text;
  const lines: string[] = [];
  for (let index = 0; index < text.length; index += width)
    lines.push(text.slice(index, index + width));
  return lines.join('\n');
}

export function encodeBytes(bytes: Uint8Array, variant: Variant, wrap: Wrap = 0): string {
  return wrapLines(variant === 'url' ? toBase64Url(bytes) : toBase64(bytes), wrap);
}

export function encodeText(text: string, variant: Variant, wrap: Wrap = 0): string {
  return encodeBytes(utf8Encode(text), variant, wrap);
}

export function buildDataUri(mime: string, base64: string): string {
  return `data:${mime === '' ? 'application/octet-stream' : mime};base64,${base64}`;
}

export type DecodeResult =
  { ok: true; bytes: Bytes; mime: string | null } | { ok: false; error: string };

const DATA_URI = /^data:([^,]*?),([\s\S]*)$/i;

/**
 * Decode Base64 (whitespace and line breaks ignored, padding optional) or a whole `data:` URI
 * (`;base64` or percent-encoded). The error explains what is wrong — including the common
 * mix-up between standard Base64 and Base64URL.
 */
export function decodeBase64Input(input: string, variant: Variant): DecodeResult {
  const trimmed = input.trim();
  const dataUri = DATA_URI.exec(trimmed);
  if (dataUri) {
    const [, meta = '', body = ''] = dataUri;
    const parameters = meta.split(';');
    const isBase64 = parameters.some((part) => part.toLowerCase() === 'base64');
    // RFC 2397: an omitted media type means text/plain.
    const declared = parameters[0]?.trim().toLowerCase() ?? '';
    const mime = declared === '' ? 'text/plain' : declared;
    if (!isBase64) {
      try {
        return { ok: true, bytes: utf8Encode(decodeURIComponent(body)), mime };
      } catch {
        return { ok: false, error: 'The data URI contains malformed percent-encoding.' };
      }
    }
    const decoded = decodeBody(body, body.includes('-') || body.includes('_') ? 'url' : 'standard');
    return decoded.ok ? { ...decoded, mime } : decoded;
  }
  return decodeBody(trimmed, variant);
}

function decodeBody(text: string, variant: Variant): DecodeResult {
  const body = text.replace(/\s+/g, '');
  try {
    return {
      ok: true,
      bytes: variant === 'url' ? fromBase64Url(body) : fromBase64(body),
      mime: null,
    };
  } catch (error) {
    if (variant === 'standard' && /[-_]/.test(body) && !/[+/]/.test(body)) {
      return {
        ok: false,
        error: 'This looks like Base64URL (it uses - and _). Switch the variant.',
      };
    }
    if (variant === 'url' && /[+/]/.test(body) && !/[-_]/.test(body)) {
      return {
        ok: false,
        error: 'This looks like standard Base64 (it uses + and /). Switch the variant.',
      };
    }
    if (/=[^=]/.test(body)) return { ok: false, error: 'Padding (=) may only appear at the end.' };
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid Base64.' };
  }
}

/** Decoded bytes as text when they are valid UTF-8 without NUL bytes; null for binary data. */
export function bytesAsText(bytes: Uint8Array): string | null {
  try {
    const text = utf8Decode(bytes);
    return text.includes('\u0000') ? null : text;
  } catch {
    return null;
  }
}

interface Signature {
  mime: string;
  extension: string;
  test: (bytes: Uint8Array) => boolean;
}

const startsWith = (bytes: Uint8Array, prefix: readonly number[], offset = 0) =>
  prefix.every((byte, index) => bytes[offset + index] === byte);
const ascii = (text: string) => Array.from(text, (character) => character.charCodeAt(0));

const SIGNATURES: readonly Signature[] = [
  {
    mime: 'image/png',
    extension: 'png',
    test: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  { mime: 'image/jpeg', extension: 'jpg', test: (b) => startsWith(b, [0xff, 0xd8, 0xff]) },
  { mime: 'image/gif', extension: 'gif', test: (b) => startsWith(b, ascii('GIF8')) },
  {
    mime: 'image/webp',
    extension: 'webp',
    test: (b) => startsWith(b, ascii('RIFF')) && startsWith(b, ascii('WEBP'), 8),
  },
  { mime: 'image/avif', extension: 'avif', test: (b) => startsWith(b, ascii('ftypavif'), 4) },
  { mime: 'image/bmp', extension: 'bmp', test: (b) => startsWith(b, ascii('BM')) && b.length > 26 },
  { mime: 'application/pdf', extension: 'pdf', test: (b) => startsWith(b, ascii('%PDF-')) },
  {
    mime: 'application/zip',
    extension: 'zip',
    test: (b) => startsWith(b, [0x50, 0x4b, 0x03, 0x04]),
  },
  { mime: 'application/gzip', extension: 'gz', test: (b) => startsWith(b, [0x1f, 0x8b]) },
];

/** Identify a file type from its first bytes ("magic numbers"). */
export function sniffType(bytes: Uint8Array): { mime: string; extension: string } | null {
  const match = SIGNATURES.find((signature) => signature.test(bytes));
  return match ? { mime: match.mime, extension: match.extension } : null;
}

const PREVIEWABLE = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/avif',
  'image/bmp',
]);

/**
 * MIME type to preview decoded bytes as an image, or null. Only raster formats recognised from
 * the bytes themselves qualify — a declared MIME type alone is never trusted, so SVG/HTML
 * payloads are never rendered.
 */
export function previewImageType(bytes: Uint8Array): string | null {
  const sniffed = sniffType(bytes);
  return sniffed && PREVIEWABLE.has(sniffed.mime) ? sniffed.mime : null;
}

const EXTENSIONS: Readonly<Record<string, string>> = {
  'text/plain': 'txt',
  'text/html': 'html',
  'text/css': 'css',
  'text/csv': 'csv',
  'text/javascript': 'js',
  'application/json': 'json',
  'application/xml': 'xml',
  'image/svg+xml': 'svg',
  'image/x-icon': 'ico',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'video/mp4': 'mp4',
  'font/woff2': 'woff2',
};

/** `decoded.<ext>` from the bytes' signature, else the data URI's MIME type, else `.bin`. */
export function decodedFileName(bytes: Uint8Array, mime: string | null): string {
  const extension =
    sniffType(bytes)?.extension ??
    (mime ? (EXTENSIONS[mime] ?? SIGNATURES.find((s) => s.mime === mime)?.extension) : undefined) ??
    (bytesAsText(bytes) !== null ? 'txt' : 'bin');
  return `decoded.${extension}`;
}

/** Characters (Unicode code points) and UTF-8 bytes of a string. */
export function textStats(text: string): { characters: number; bytes: number } {
  return { characters: Array.from(text).length, bytes: utf8Encode(text).length };
}

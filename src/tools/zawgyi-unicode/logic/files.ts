import { baseName, type FileLike, sanitizeFileName } from '@/utils/files';

export type TextFormat = 'srt' | 'vtt' | 'txt' | 'md' | 'csv';

export const FILE_EXTENSIONS: readonly TextFormat[] = ['srt', 'vtt', 'txt', 'md', 'csv'];
export const FILE_ACCEPT = FILE_EXTENSIONS.map((extension) => `.${extension}`).join(',');
export const MAX_TEXT_FILE_BYTES = 20 * 1024 ** 2;

export function formatOf(name: string): TextFormat | null {
  const extension = name.toLowerCase().split('.').pop() ?? '';
  return (FILE_EXTENSIONS as readonly string[]).includes(extension)
    ? (extension as TextFormat)
    : null;
}

export function validateTextFile(file: FileLike): string | null {
  if (formatOf(file.name) === null) return 'Choose a .srt, .vtt, .txt, .md or .csv file.';
  if (file.size > MAX_TEXT_FILE_BYTES) return 'This file is larger than 20 MiB.';
  return null;
}

/** `movie.srt` + unicode → `movie-unicode.srt`. */
export function convertedFileName(name: string, encoding: 'unicode' | 'zawgyi'): string {
  const format = formatOf(name) ?? 'txt';
  return `${sanitizeFileName(baseName(name), 'converted')}-${encoding}.${format}`;
}

/**
 * Decode a text file: UTF-16 (LE/BE) when it starts with a byte-order mark, otherwise strict
 * UTF-8 (a UTF-8 BOM is removed). Zawgyi and Unicode text are both stored as Myanmar-block code
 * points, so this decoding is the same for either encoding.
 */
export function decodeTextFile(bytes: Uint8Array): { text: string; hadBom: boolean } {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { text: new TextDecoder('utf-16le').decode(bytes.subarray(2)), hadBom: true };
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { text: new TextDecoder('utf-16be').decode(bytes.subarray(2)), hadBom: true };
  }
  const hadBom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  try {
    return {
      text: new TextDecoder('utf-8', { fatal: true }).decode(hadBom ? bytes.subarray(3) : bytes),
      hadBom,
    };
  } catch {
    throw new Error('This file is not UTF-8 or UTF-16 text. Save it as UTF-8 and try again.');
  }
}

/** UTF-8 bytes for download, optionally with a byte-order mark (some older players need it). */
export function encodeTextFile(text: string, withBom: boolean): Uint8Array<ArrayBuffer> {
  const body = new TextEncoder().encode(text);
  if (!withBom) return body;
  const out = new Uint8Array(body.length + 3);
  out.set([0xef, 0xbb, 0xbf], 0);
  out.set(body, 3);
  return out;
}

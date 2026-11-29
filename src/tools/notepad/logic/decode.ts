import { detectEol, type Eol, normalizeNewlines } from './text';

/** Largest file the notepad opens (a textarea gets sluggish well before browser limits). */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export type DecodedFile =
  { ok: true; text: string; eol: Eol; warning: string | null } | { ok: false; error: string };

/** How many leading bytes are checked for NUL (binary files almost always have one early). */
const BINARY_SNIFF_BYTES = 8000;

function decode(bytes: Uint8Array, encoding: string, fatal: boolean): string {
  return new TextDecoder(encoding, { fatal }).decode(bytes);
}

/**
 * Decode an opened file as text: UTF-8 (a BOM is dropped), or UTF-16 when it starts with a
 * UTF-16 BOM. Invalid UTF-8 is decoded with U+FFFD replacements and a warning; files that look
 * binary are refused. Line endings are normalised to LF, remembering the file's own style.
 */
export function decodeTextFile(bytes: Uint8Array): DecodedFile {
  const utf16 =
    bytes[0] === 0xff && bytes[1] === 0xfe
      ? 'utf-16le'
      : bytes[0] === 0xfe && bytes[1] === 0xff
        ? 'utf-16be'
        : null;

  let raw: string;
  let warning: string | null = null;
  if (utf16) {
    raw = decode(bytes, utf16, false);
    warning = 'This file was UTF-16; saving writes it back as UTF-8.';
  } else {
    if (bytes.subarray(0, BINARY_SNIFF_BYTES).includes(0)) {
      return { ok: false, error: 'This looks like a binary file, not plain text.' };
    }
    try {
      raw = decode(bytes, 'utf-8', true);
    } catch {
      raw = decode(bytes, 'utf-8', false);
      warning = 'This file isn’t valid UTF-8, so some characters were replaced with �.';
    }
  }
  return { ok: true, text: normalizeNewlines(raw), eol: detectEol(raw), warning };
}

export function fileTooLarge(size: number): boolean {
  return size > MAX_FILE_BYTES;
}

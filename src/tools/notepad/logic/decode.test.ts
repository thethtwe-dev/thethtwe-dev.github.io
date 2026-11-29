import { describe, expect, it } from 'vitest';

import { decodeTextFile, fileTooLarge, MAX_FILE_BYTES } from './decode';

const utf8 = (text: string) => new TextEncoder().encode(text);

describe('decodeTextFile', () => {
  it('decodes UTF-8 (dropping a BOM) and remembers CRLF line endings', () => {
    expect(decodeTextFile(utf8('Hello\r\nမင်္ဂလာပါ\r\n'))).toEqual({
      ok: true,
      text: 'Hello\nမင်္ဂလာပါ\n',
      eol: 'crlf',
      warning: null,
    });
    expect(decodeTextFile(new Uint8Array([0xef, 0xbb, 0xbf, 0x68, 0x69]))).toMatchObject({
      ok: true,
      text: 'hi',
      eol: 'lf',
    });
  });

  it('decodes UTF-16 with a BOM and says it will be saved as UTF-8', () => {
    const le = new Uint8Array([0xff, 0xfe, 0x68, 0x00, 0x69, 0x00]);
    const be = new Uint8Array([0xfe, 0xff, 0x00, 0x68, 0x00, 0x69]);
    expect(decodeTextFile(le)).toMatchObject({ ok: true, text: 'hi', warning: /UTF-16/ });
    expect(decodeTextFile(be)).toMatchObject({ ok: true, text: 'hi' });
  });

  it('replaces invalid UTF-8 with a warning and refuses binary files', () => {
    const latin1 = new Uint8Array([0x63, 0x61, 0x66, 0xe9]); // "café" in Windows-1252
    expect(decodeTextFile(latin1)).toMatchObject({
      ok: true,
      text: `caf${String.fromCharCode(0xfffd)}`,
      warning: /isn’t valid UTF-8/,
    });
    expect(decodeTextFile(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01]))).toEqual({
      ok: false,
      error: 'This looks like a binary file, not plain text.',
    });
  });

  it('limits the file size', () => {
    expect(fileTooLarge(MAX_FILE_BYTES)).toBe(false);
    expect(fileTooLarge(MAX_FILE_BYTES + 1)).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';

import { utf8Encode } from '@/utils/encoding';

import { crc32, createZip, dosDateTime, uniqueFileNames } from './zip';

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Tiny reader for the archives we write: walks the central directory and returns name → bytes. */
function readZip(bytes: Uint8Array): Map<string, Uint8Array> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let cursor = view.getUint32(end + 16, true);
  const files = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i += 1) {
    expect(view.getUint32(cursor, true)).toBe(0x02014b50);
    const crc = view.getUint32(cursor + 16, true);
    const size = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    expect(view.getUint32(localOffset, true)).toBe(0x04034b50);
    const localNameLength = view.getUint16(localOffset + 26, true);
    const start = localOffset + 30 + localNameLength;
    const data = bytes.subarray(start, start + size);
    expect(crc32(data)).toBe(crc);
    files.set(name, data);
    cursor += 46 + nameLength;
  }
  return files;
}

describe('crc32', () => {
  it('matches the standard check value', () => {
    expect(crc32(utf8Encode('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });
});

describe('dosDateTime', () => {
  it('packs local date and time with 2-second resolution', () => {
    expect(dosDateTime(new Date(2026, 10, 29, 13, 45, 31))).toEqual({
      time: (13 << 11) | (45 << 5) | 15,
      date: (46 << 9) | (11 << 5) | 29,
    });
    expect(dosDateTime(new Date(1970, 0, 1)).date >> 9).toBe(0);
  });
});

describe('createZip', () => {
  it('writes a readable archive with UTF-8 names', () => {
    const archive = concat(
      createZip(
        [
          { name: 'photo-optimized.webp', data: new Uint8Array([1, 2, 3]) },
          { name: 'ကော်ဖီ.jpg', data: utf8Encode('hello') },
          { name: 'empty.png', data: new Uint8Array() },
        ],
        new Date(2026, 0, 1),
      ),
    );
    const files = readZip(archive);
    expect([...files.keys()]).toEqual(['photo-optimized.webp', 'ကော်ဖီ.jpg', 'empty.png']);
    expect([...(files.get('photo-optimized.webp') ?? [])]).toEqual([1, 2, 3]);
    expect(new TextDecoder().decode(files.get('ကော်ဖီ.jpg'))).toBe('hello');
    expect(files.get('empty.png')?.length).toBe(0);
  });

  it('writes a valid empty archive', () => {
    expect(readZip(concat(createZip([], new Date()))).size).toBe(0);
  });
});

describe('uniqueFileNames', () => {
  it('suffixes duplicates before the extension, case-insensitively', () => {
    expect(uniqueFileNames(['a.webp', 'A.webp', 'a.webp', 'b.webp', 'noext', 'noext'])).toEqual([
      'a.webp',
      'A (2).webp',
      'a (3).webp',
      'b.webp',
      'noext',
      'noext (2)',
    ]);
  });
});

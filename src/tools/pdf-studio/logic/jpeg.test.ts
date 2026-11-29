import { describe, expect, it } from 'vitest';

import { containsAscii, ROTATED_JPEG } from './fixtures';
import { isJpeg, readJpegOrientation, stripJpegMetadata } from './jpeg';

/** Build a JPEG-shaped byte string from segments (enough structure for the parser). */
/** ASCII text → byte values. */
const ascii = (text: string) => Array.from({ length: text.length }, (_, i) => text.charCodeAt(i));

function segment(marker: number, payload: number[] | string): number[] {
  const body = typeof payload === 'string' ? ascii(payload) : payload;
  const length = body.length + 2;
  return [0xff, marker, length >> 8, length & 0xff, ...body];
}

function exif(orientation: number, littleEndian: boolean): number[] {
  const u16 = (value: number) =>
    littleEndian ? [value & 0xff, value >> 8] : [value >> 8, value & 0xff];
  const u32 = (value: number) =>
    littleEndian
      ? [value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff, value >>> 24]
      : [value >>> 24, (value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
  const header = [...(littleEndian ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8)];
  const entry = [...u16(0x0112), ...u16(3), ...u32(1), ...u16(orientation), 0, 0];
  return ascii('Exif\0\0').concat(header, u16(1), entry, u32(0));
}

const SCAN = [0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56]; // stuffed FF00 and a restart marker

function jpeg(...segments: number[][]): Uint8Array {
  return new Uint8Array([
    0xff,
    0xd8,
    ...segments.flat(),
    ...segment(0xda, [1, 1, 0, 0, 63, 0]),
    ...SCAN,
    0xff,
    0xd9,
  ]);
}

describe('readJpegOrientation', () => {
  it('reads big- and little-endian EXIF orientation', () => {
    expect(readJpegOrientation(jpeg(segment(0xe1, exif(6, false))))).toBe(6);
    expect(readJpegOrientation(jpeg(segment(0xe1, exif(8, true))))).toBe(8);
    expect(readJpegOrientation(ROTATED_JPEG)).toBe(6);
  });

  it('defaults to 1 without EXIF, with junk values or for non-JPEGs', () => {
    expect(readJpegOrientation(jpeg(segment(0xe0, 'JFIF\0')))).toBe(1);
    expect(readJpegOrientation(jpeg(segment(0xe1, exif(42, true))))).toBe(1);
    expect(readJpegOrientation(jpeg(segment(0xe1, 'Exif\0\0MM')))).toBe(1); // truncated TIFF
    expect(readJpegOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(1);
  });
});

describe('stripJpegMetadata', () => {
  it('keeps decoding segments and drops metadata, comments and trailing data', () => {
    const app0 = segment(0xe0, 'JFIF\0');
    const icc = segment(0xe2, 'ICC_PROFILE\0data');
    const adobe = segment(0xee, 'Adobe');
    const dqt = segment(0xdb, [0, 1, 2]);
    const input = new Uint8Array([
      ...jpeg(
        app0,
        segment(0xe1, exif(6, false)),
        segment(0xe1, 'http://ns.adobe.com/xap/1.0/\0<x:gps/>'),
        icc,
        segment(0xe2, 'MPF\0index'),
        segment(0xed, 'Photoshop 3.0\0iptc'),
        adobe,
        segment(0xfe, 'secret'),
        dqt,
      ),
      ...[0xff, 0xd8, 0x01, 0x02], // secondary image after EOI
    ]);

    const output = stripJpegMetadata(input);
    expect(output).toEqual(
      new Uint8Array([
        0xff,
        0xd8,
        ...app0,
        ...icc,
        ...adobe,
        ...dqt,
        ...segment(0xda, [1, 1, 0, 0, 63, 0]),
        ...SCAN,
        0xff,
        0xd9,
      ]),
    );
  });

  it('cleans a real camera-style JPEG and keeps it decodable', () => {
    const output = stripJpegMetadata(ROTATED_JPEG);
    expect(output).not.toBeNull();
    if (!output) return;
    expect(isJpeg(output)).toBe(true);
    expect(containsAscii(ROTATED_JPEG, 'LeakCam')).toBe(true);
    expect(containsAscii(output, 'LeakCam')).toBe(false);
    expect(containsAscii(output, 'secret comment')).toBe(false);
    expect(containsAscii(output, 'TRAILING')).toBe(false);
    expect(readJpegOrientation(output)).toBe(1);
  });

  it('handles progressive JPEGs with several scans', () => {
    const dht = segment(0xc4, [0x10, 0xff, 0xd9]); // table data may contain FF D9
    const input = new Uint8Array([
      0xff,
      0xd8,
      ...segment(0xda, [1, 1, 0, 0, 0, 0]),
      0x11,
      ...dht,
      ...segment(0xda, [1, 1, 0, 1, 63, 0]),
      0x22,
      0xff,
      0xd9,
    ]);
    expect(stripJpegMetadata(input)).toEqual(input);
  });

  it('rejects malformed data', () => {
    expect(stripJpegMetadata(new Uint8Array([0xff, 0xd8, 0x00]))).toBeNull();
    expect(stripJpegMetadata(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x40]))).toBeNull();
    expect(stripJpegMetadata(jpeg().subarray(0, 12))).toBeNull(); // no EOI
    expect(isJpeg(new Uint8Array([1, 2, 3]))).toBe(false);
  });
});

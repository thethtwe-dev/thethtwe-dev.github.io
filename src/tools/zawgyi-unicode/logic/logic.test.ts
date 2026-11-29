import { describe, expect, it, vi } from 'vitest';

import { convertLine, convertText, outputEncoding, planFor, splitKeepingEnds } from './convert';
import { confidenceOf, describeDetection, detectEncoding } from './detect';
import {
  convertedFileName,
  decodeTextFile,
  encodeTextFile,
  formatOf,
  validateTextFile,
} from './files';
import { UNICODE_SAMPLE, ZAWGYI_SAMPLE } from './sample';
import { isTimingLine, structuralLines } from './subtitles';

const Z_COUNTRY = 'ျမန္မာႏိုင္ငံ';
const U_COUNTRY = 'မြန်မာနိုင်ငံ';
const Z_STUDENT = 'ေက်ာင္းသား';
const U_STUDENT = 'ကျောင်းသား';

describe('detectEncoding', () => {
  it('recognises the Unicode and Zawgyi samples with high confidence', () => {
    expect(detectEncoding(UNICODE_SAMPLE)).toMatchObject({
      encoding: 'unicode',
      confidence: 'high',
    });
    expect(detectEncoding(ZAWGYI_SAMPLE)).toMatchObject({ encoding: 'zawgyi', confidence: 'high' });
  });

  it('flags documents that mix both encodings', () => {
    const detection = detectEncoding(`${UNICODE_SAMPLE}\n${ZAWGYI_SAMPLE}`);
    expect(detection.encoding).toBe('mixed');
    expect(detection.zawgyiLines).toBeGreaterThan(0);
    expect(detection.unicodeLines).toBeGreaterThan(0);
    expect(describeDetection(detection)).toMatch(/\d+ Zawgyi and \d+ Unicode lines/);
  });

  it('reports non-Myanmar and empty text', () => {
    expect(detectEncoding('')).toMatchObject({ encoding: 'none', probability: null });
    expect(detectEncoding('Hello, world 123')).toMatchObject({ encoding: 'none' });
    expect(describeDetection(detectEncoding('abc'))).toMatch(/no myanmar/i);
  });

  it('admits uncertainty for very short text valid in both encodings', () => {
    const detection = detectEncoding('ပါ');
    expect(detection.confidence).toBe('low');
    expect(describeDetection(detection)).toMatch(/uncertain/i);
    expect(confidenceOf(0.995)).toBe('high');
    expect(confidenceOf(0.05)).toBe('medium');
    expect(confidenceOf(0.6)).toBe('low');
  });

  it('is not fooled by a few short lines in a long document', () => {
    const text = `${UNICODE_SAMPLE}\n${UNICODE_SAMPLE}\nပါ\nOK`;
    expect(detectEncoding(text).encoding).toBe('unicode');
  });
});

describe('planning and line conversion', () => {
  const zawgyi = detectEncoding(ZAWGYI_SAMPLE);

  it('resolves Auto from the detection, and honours explicit directions', () => {
    expect(planFor('auto', zawgyi)).toBe('z2u');
    expect(planFor('auto', detectEncoding(UNICODE_SAMPLE))).toBe('u2z');
    expect(planFor('auto', detectEncoding(`${UNICODE_SAMPLE}\n${ZAWGYI_SAMPLE}`))).toBe(
      'fix-mixed',
    );
    expect(planFor('auto', detectEncoding('abc'))).toBe('none');
    expect(planFor('u2z', zawgyi)).toBe('u2z');
    expect(outputEncoding('u2z')).toBe('zawgyi');
    expect(outputEncoding('fix-mixed')).toBe('unicode');
    expect(outputEncoding('none')).toBeNull();
  });

  it('leaves lines without Myanmar text untouched', () => {
    expect(convertLine('00:00:01,000 --> 00:00:02,000', 'z2u')).toBe(
      '00:00:01,000 --> 00:00:02,000',
    );
    expect(convertLine(Z_COUNTRY, 'none')).toBe(Z_COUNTRY);
  });

  it('fixes only the Zawgyi lines of a mixed document', () => {
    expect(convertLine(Z_COUNTRY, 'fix-mixed')).toBe(U_COUNTRY);
    expect(convertLine(UNICODE_SAMPLE.split('\n')[1] ?? '', 'fix-mixed')).toBe(
      UNICODE_SAMPLE.split('\n')[1],
    );
  });
});

describe('convertText', () => {
  it('keeps every line ending (CRLF, LF, CR) and counts changed lines', async () => {
    const result = await convertText(`${Z_COUNTRY}\r\nabc\n${Z_STUDENT}\r`, 'z2u');
    expect(result).toEqual({
      text: `${U_COUNTRY}\r\nabc\n${U_STUDENT}\r`,
      changedLines: 2,
      totalLines: 4,
    });
    expect(splitKeepingEnds('a\r\nb')).toEqual({ lines: ['a', 'b'], ends: ['\r\n', ''] });
    expect((await convertText('', 'z2u')).totalLines).toBe(0);
  });

  it('yields between chunks, reports progress, and can be aborted', async () => {
    const text = Array.from({ length: 10 }, () => Z_COUNTRY).join('\n');
    const progress = vi.fn();
    await convertText(text, 'z2u', { chunkSize: 3, onProgress: progress });
    expect(progress).toHaveBeenCalledWith(3, 10);
    expect(progress).toHaveBeenLastCalledWith(10, 10);

    const controller = new AbortController();
    const pending = convertText(text, 'z2u', { chunkSize: 3, signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('subtitles', () => {
  it('detects SRT and WebVTT timing lines', () => {
    expect(isTimingLine('00:00:01,000 --> 00:00:03,500')).toBe(true);
    expect(isTimingLine('01:02.345 --> 01:04.000 align:start position:10%')).toBe(true);
    expect(isTimingLine('1')).toBe(false);
    expect(isTimingLine('a --> b')).toBe(false);
  });

  it('converts SRT dialogue only, keeping cue numbers and timestamps byte-for-byte', async () => {
    const srt = [
      '1',
      '00:00:01,000 --> 00:00:03,500',
      Z_COUNTRY,
      '',
      '2',
      '00:00:04,000 --> 00:00:06,000',
      `<i>${Z_STUDENT}</i>`,
      '2020',
      '',
    ].join('\r\n');
    const lines = srt.split('\r\n');
    const keep = structuralLines(lines, 'srt');
    expect(keep).toEqual([true, true, false, false, true, true, false, false, false]);

    const result = await convertText(srt, 'z2u', { keep: (index) => keep[index] ?? false });
    expect(result.text).toBe(
      [
        '1',
        '00:00:01,000 --> 00:00:03,500',
        U_COUNTRY,
        '',
        '2',
        '00:00:04,000 --> 00:00:06,000',
        `<i>${U_STUDENT}</i>`,
        '2020',
        '',
      ].join('\r\n'),
    );
  });

  it('keeps WebVTT header, NOTE blocks, cue identifiers and cue settings', async () => {
    const vtt = [
      `WEBVTT - ${Z_COUNTRY}`,
      'Kind: captions',
      '',
      `NOTE ${Z_STUDENT}`,
      'second note line',
      '',
      'intro',
      '00:01.000 --> 00:04.000 align:start position:10%',
      `<v Speaker>${Z_COUNTRY}</v>`,
      '',
      '00:05.000 --> 00:06.000',
      Z_STUDENT,
    ];
    const keep = structuralLines(vtt, 'vtt');
    expect(keep).toEqual([
      true,
      true,
      false,
      true,
      true,
      false,
      true,
      true,
      false,
      false,
      true,
      false,
    ]);
    const result = await convertText(vtt.join('\n'), 'z2u', { keep: (i) => keep[i] ?? false });
    const out = result.text.split('\n');
    expect(out.slice(0, 8)).toEqual(vtt.slice(0, 8));
    expect(out[8]).toBe(`<v Speaker>${U_COUNTRY}</v>`);
    expect(out[11]).toBe(U_STUDENT);
  });

  it('protects nothing in plain text formats', () => {
    expect(structuralLines(['1', '00:00:01,000 --> 00:00:02,000'], 'txt')).toEqual([false, false]);
  });
});

describe('files', () => {
  it('validates names and sizes, and names converted files', () => {
    expect(formatOf('Movie.SRT')).toBe('srt');
    expect(formatOf('notes.docx')).toBeNull();
    expect(validateTextFile({ name: 'a.docx', type: '', size: 1 })).toMatch(/\.srt/);
    expect(validateTextFile({ name: 'a.srt', type: '', size: 21 * 1024 ** 2 })).toMatch(/20 MiB/);
    expect(validateTextFile({ name: 'a.vtt', type: 'text/vtt', size: 10 })).toBeNull();
    expect(convertedFileName('Movie (2024).srt', 'unicode')).toBe('Movie (2024)-unicode.srt');
    expect(convertedFileName('notes.txt', 'zawgyi')).toBe('notes-zawgyi.txt');
  });

  it('decodes UTF-8 (with or without BOM) and UTF-16 with BOM', () => {
    const utf8 = new TextEncoder().encode(U_COUNTRY);
    expect(decodeTextFile(utf8)).toEqual({ text: U_COUNTRY, hadBom: false });
    expect(decodeTextFile(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8]))).toEqual({
      text: U_COUNTRY,
      hadBom: true,
    });
    const utf16 = new Uint8Array([0xff, 0xfe, 0x00, 0x10, 0x41, 0x00]); // BOM, U+1000, "A"
    expect(decodeTextFile(utf16).text).toBe(`${String.fromCharCode(0x1000)}A`);
    expect(() => decodeTextFile(new Uint8Array([0xc3, 0x28]))).toThrow(/UTF-8/);
  });

  it('encodes UTF-8 output with an optional BOM', () => {
    expect([...encodeTextFile('A', false)]).toEqual([0x41]);
    expect([...encodeTextFile('A', true)]).toEqual([0xef, 0xbb, 0xbf, 0x41]);
  });
});

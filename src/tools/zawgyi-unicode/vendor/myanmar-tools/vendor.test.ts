/**
 * The upstream myanmar-tools test suites, run against the vendored port. Any difference from
 * upstream behaviour fails here.
 */
import { describe, expect, it } from 'vitest';

import { normalizeZawgyi, unicodeToZawgyi, zawgyiToUnicode } from './converter';
import { zawgyiProbability } from './detector';
import compatibility from './testdata/compatibility.tsv?raw';
import pairs from './testdata/converter-pairs.json';
import mmgovUnicode from './testdata/mmgov_unicode_out.txt?raw';
import mmgovZawgyi from './testdata/mmgov_zawgyi_src.txt?raw';
import normalizePairs from './testdata/normalize-pairs.json';
import udhrUnicode from './testdata/udhr_mya_unicode_src.txt?raw';
import udhrZawgyi from './testdata/udhr_mya_zawgyi_out.txt?raw';

describe('vendored ZawgyiConverter', () => {
  it(`converts the ${String(pairs.length)} upstream Zawgyi → Unicode pairs`, () => {
    for (const { z, u } of pairs) expect(zawgyiToUnicode(z)).toBe(u);
  });

  it('converts the Myanmar government corpus exactly (Z → U)', () => {
    const expected = mmgovUnicode.split('\n');
    mmgovZawgyi.split('\n').forEach((line, index) => {
      expect(zawgyiToUnicode(line)).toBe(expected[index]);
    });
  });

  it('normalizes Zawgyi like upstream', () => {
    for (const { z, zn } of normalizePairs) expect(normalizeZawgyi(z)).toBe(zn);
  });

  it('converts the UDHR corpus (U → Z), equal after Zawgyi normalization as upstream checks', () => {
    const expected = udhrZawgyi.split('\n');
    udhrUnicode.split('\n').forEach((line, index) => {
      expect(normalizeZawgyi(unicodeToZawgyi(line))).toBe(normalizeZawgyi(expected[index] ?? ''));
    });
  });
});

describe('vendored ZawgyiDetector', () => {
  it('separates strong Unicode and Zawgyi signals', () => {
    expect(zawgyiProbability('အပြည်ပြည်ဆိုင်ရာ လူ့အခွင့်အရေး ကြေညာစာတမ်း')).toBeLessThan(0.001);
    expect(zawgyiProbability('အျပည္ျပည္ဆိုင္ရာ လူ႔အခြင့္အေရး ေၾကညာစာတမ္း')).toBeGreaterThan(0.999);
  });

  it('matches the upstream compatibility table', () => {
    const rows = compatibility
      .split('\n')
      .filter((line) => line.trim() !== '' && !line.startsWith('#'));
    expect(rows.length).toBeGreaterThan(40);
    for (const row of rows) {
      const tab = row.indexOf('\t');
      const expected = Number(row.slice(0, tab));
      const actual = zawgyiProbability(row.slice(tab + 1));
      if (expected === Number.NEGATIVE_INFINITY) {
        expect(actual).toBe(Number.NEGATIVE_INFINITY);
      } else if (expected === 0) {
        expect(actual).toBeLessThan(1e-12);
      } else {
        expect(Math.abs((actual - expected) / expected)).toBeLessThan(1e-4);
      }
    }
  });
});

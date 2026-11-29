import { describe, expect, it } from 'vitest';

import {
  add,
  compare,
  dec,
  div,
  floor,
  normalizeDigits,
  parseDecimal,
  rational,
  toFixedString,
} from './rational';

const n = (text: string) => dec(text);

describe('rational arithmetic', () => {
  it('is exact where floats are not', () => {
    expect(toFixedString(add(n('0.1'), n('0.2')), 20)).toBe('0.3');
    expect(compare(add(n('0.1'), n('0.2')), n('0.3'))).toBe(0);
    expect(toFixedString(div(n('1'), n('3')), 5)).toBe('0.33333');
    expect(toFixedString(n('2.5'), 0)).toBe('3');
    expect(toFixedString(n('-2.5'), 0)).toBe('-3');
    expect(toFixedString(n('-0.0001'), 2)).toBe('0');
    expect(floor(rational(-7n, 2n))).toBe(-4n);
    expect(() => rational(1n, 0n)).toThrow(RangeError);
  });

  it('parses decimals strictly, with separators, exponents and Myanmar digits', () => {
    expect(parseDecimal('1,234.50')).toEqual(rational(2469n, 2n));
    expect(parseDecimal(' -0.5 ')).toEqual(rational(-1n, 2n));
    expect(parseDecimal('.25')).toEqual(rational(1n, 4n));
    expect(parseDecimal('1.5e3')).toEqual(rational(1500n));
    expect(parseDecimal('၁၂၃.၅')).toEqual(rational(247n, 2n));
    expect(normalizeDigits('၂၀၂၆')).toBe('2026');
    for (const bad of ['', '.', 'abc', '1.2.3', '1e', '--1', '0x10', '1e999']) {
      expect(parseDecimal(bad)).toBeNull();
    }
  });
});

import { describe, expect, it } from 'vitest';

import { formatAmount, formatValue, plainValue } from './format';
import {
  breakdown,
  compoundToYway,
  goldPrices,
  gramsToYway,
  KYATTHA_STANDARDS,
  ywayText,
  ywayToGrams,
} from './gold';
import { plotArea } from './plot';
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
import { convert, convertTemperature, findUnit, type UnitCategory, type UnitDef } from './units';

const unit = (category: UnitCategory, id: string): UnitDef => {
  const found = findUnit(category, id);
  if (!found) throw new Error(id);
  return found;
};
const n = (text: string) => dec(text);
const show = (value: ReturnType<typeof dec>) => formatValue(value);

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

describe('formatting', () => {
  it('shows exact integers in full and other values to 10 significant figures', () => {
    expect(show(n('1099511627776'))).toBe('1,099,511,627,776');
    expect(show(n('222.967296'))).toBe('222.967296');
    expect(show(div(n('2400'), n('43560')))).toBe('0.05509641873');
    expect(show(n('0.3'))).toBe('0.3');
    expect(show(div(n('1'), n('1099511627776')))).toBe('9.094947018E-13');
    expect(plainValue(n('1234567.5'))).toBe('1234567.5');
    expect(plainValue(div(n('1'), n('1099511627776')))).toBe('9.094947018e-13');
    expect(formatAmount(n('35156.25'))).toBe('35,156.25');
    expect(formatAmount(div(n('4500000'), n('16.606')))).toBe('270,986.39');
  });
});

describe('unit conversions', () => {
  it('converts length, including Myanmar units', () => {
    expect(show(convert(n('1'), unit('length', 'mi'), unit('length', 'km')))).toBe('1.609344');
    expect(show(convert(n('1'), unit('length', 'taung'), unit('length', 'in')))).toBe('18');
    expect(show(convert(n('1'), unit('length', 'lan'), unit('length', 'ft')))).toBe('6');
    expect(show(convert(n('12'), unit('length', 'in'), unit('length', 'ft')))).toBe('1');
  });

  it('converts area exactly', () => {
    expect(show(convert(n('1'), unit('area', 'acre'), unit('area', 'sqft')))).toBe('43,560');
    expect(show(convert(n('1'), unit('area', 'ha'), unit('area', 'acre')))).toBe('2.471053815');
    expect(show(convert(n('1'), unit('area', 'sqmi'), unit('area', 'acre')))).toBe('640');
    expect(show(convert(n('1'), unit('area', 'km2'), unit('area', 'ha')))).toBe('100');
  });

  it('converts weight, including viss and kyattha', () => {
    expect(show(convert(n('1'), unit('weight', 'viss'), unit('weight', 'kyattha')))).toBe('100');
    expect(show(convert(n('1'), unit('weight', 'viss'), unit('weight', 'kg')))).toBe('1.63293');
    expect(show(convert(n('1'), unit('weight', 'lb'), unit('weight', 'oz')))).toBe('16');
    expect(show(convert(n('1'), unit('weight', 't'), unit('weight', 'kg')))).toBe('1,000');
  });

  it('keeps decimal and binary data units apart', () => {
    expect(show(convert(n('1'), unit('data', 'GB'), unit('data', 'MB')))).toBe('1,000');
    expect(show(convert(n('1'), unit('data', 'GiB'), unit('data', 'MiB')))).toBe('1,024');
    expect(show(convert(n('1'), unit('data', 'TB'), unit('data', 'GiB')))).toBe('931.3225746');
    expect(show(convert(n('1'), unit('data', 'TiB'), unit('data', 'B')))).toBe('1,099,511,627,776');
  });

  it('converts temperature exactly through kelvin', () => {
    expect(show(convertTemperature(n('100'), 'C', 'F'))).toBe('212');
    expect(show(convertTemperature(n('-40'), 'F', 'C'))).toBe('-40');
    expect(show(convertTemperature(n('0'), 'K', 'C'))).toBe('-273.15');
    expect(show(convertTemperature(n('0'), 'K', 'F'))).toBe('-459.67');
    expect(show(convertTemperature(n('98.6'), 'F', 'C'))).toBe('37');
  });
});

describe('Myanmar gold', () => {
  const compound = (kyat: string, pe: string, yway: string) =>
    compoundToYway({ kyat: n(kyat), pe: n(pe), yway: n(yway) });

  it('uses 1 kyattha = 16 pe = 128 yway', () => {
    expect(compound('1', '0', '0')).toEqual(rational(128n));
    expect(compound('0', '1', '0')).toEqual(rational(8n));
    expect(compound('1', '8', '0')).toEqual(rational(192n));
  });

  it('converts 1 ကျပ် 8 ပဲ ↔ 24.909 g on the market standard', () => {
    const grams = ywayToGrams(compound('1', '8', '0'), 'market');
    expect(show(grams)).toBe('24.909');
    expect(breakdown(gramsToYway(n('24.909'), 'market'))).toEqual({
      kyat: 1n,
      pe: 8n,
      ywayHundredths: 0n,
    });
    expect(show(ywayToGrams(compound('1', '0', '0'), 'traditional'))).toBe('16.3293');
    expect(KYATTHA_STANDARDS.market.grams).toEqual(n('16.606'));
  });

  it('breaks weights down without a remainder of 8 yway', () => {
    expect(breakdown(n('127.996'))).toEqual({ kyat: 1n, pe: 0n, ywayHundredths: 0n });
    expect(breakdown(n('11.5'))).toEqual({ kyat: 0n, pe: 1n, ywayHundredths: 350n });
    expect(ywayText(350n)).toBe('3.5');
    expect(ywayText(0n)).toBe('0');
    expect(ywayText(1205n)).toBe('12.05');
  });

  it('prices gold from the price of one kyattha', () => {
    const prices = goldPrices(n('4500000'), compound('1', '8', '0'), 'market');
    expect(formatAmount(prices.total)).toBe('6,750,000');
    expect(formatAmount(prices.perPe)).toBe('281,250');
    expect(formatAmount(prices.perYway)).toBe('35,156.25');
    expect(formatAmount(prices.perGram)).toBe('270,986.39');
  });
});

describe('plot area', () => {
  it('computes 40 × 60 ft and metre plots exactly', () => {
    const plot = plotArea(n('40'), n('60'), 'ft');
    expect(show(plot.squareFeet)).toBe('2,400');
    expect(show(plot.squareMetres)).toBe('222.967296');
    expect(show(plot.acres)).toBe('0.05509641873');

    const metric = plotArea(n('100'), n('100'), 'm');
    expect(show(metric.squareMetres)).toBe('10,000');
    expect(show(metric.acres)).toBe('2.471053815');
  });
});

import { describe, expect, it } from 'vitest';

import { dec } from '@/utils/rational';

import {
  applyPercent,
  formatNumber,
  parseField,
  percentChange,
  percentOf,
  percentRatio,
  reversePercent,
} from './percent';

const n = (text: string) => dec(text);

function ok(outcome: ReturnType<typeof percentOf>) {
  if (!outcome.ok) throw new Error(outcome.error);
  const { result } = outcome;
  return {
    value: formatNumber(result.value).display + result.unit,
    formula: result.formula,
    details: result.details.map((d) => `${d.label}: ${formatNumber(d.value).display}`),
    direction: result.direction,
  };
}

describe('formatNumber', () => {
  it('shows exact values exactly and marks rounded ones', () => {
    expect(formatNumber(n('37500'))).toEqual({ display: '37,500', plain: '37500', exact: true });
    expect(formatNumber(n('0.30000000'))).toEqual({ display: '0.3', plain: '0.3', exact: true });
    expect(formatNumber(n('-1234.5'))).toMatchObject({ display: '−1,234.5', plain: '-1234.5' });
    expect(formatNumber({ n: 1n, d: 3n })).toEqual({
      display: '≈ 0.33333333',
      plain: '0.33333333',
      exact: false,
    });
    expect(formatNumber({ n: 1n, d: 1024n }).exact).toBe(false); // 10 fraction digits
  });
});

describe('parseField', () => {
  it('accepts separators and Myanmar digits', () => {
    expect(parseField('၁၀၅,၀၀၀')).toEqual({ value: n('105000'), error: null });
    expect(parseField(' 1,250.5 ').value).toEqual(n('1250.5'));
    expect(parseField('').error).toBe('Enter a number.');
    expect(parseField('abc').error).toMatch(/Enter a number, e\.g\./);
    expect(parseField('-5', { allowNegative: false }).error).toBe('Use a positive number.');
  });
});

describe('the five modes', () => {
  it('1. percent of a number', () => {
    expect(ok(percentOf(n('15'), n('250000')))).toMatchObject({
      value: '37,500',
      formula: '250,000 × 15 ÷ 100 = 37,500',
    });
    expect(ok(percentOf(n('0.1'), n('0.2'))).value).toBe('0.0002');
  });

  it('2. percentage ratio', () => {
    expect(ok(percentRatio(n('45'), n('200')))).toMatchObject({
      value: '22.5%',
      formula: '45 ÷ 200 × 100 = 22.5%',
    });
    expect(ok(percentRatio(n('1'), n('3'))).value).toBe('≈ 33.33333333%');
    expect(percentRatio(n('5'), n('0'))).toEqual({
      ok: false,
      error: 'The total can’t be 0 — nothing is a percentage of zero.',
    });
  });

  it('3. percentage change, both directions', () => {
    expect(ok(percentChange(n('1200'), n('1500')))).toMatchObject({
      value: '25%',
      direction: 'increase',
      details: ['Difference (B − A): 300'],
      formula: '(1,500 − 1,200) ÷ 1,200 × 100 = 25%',
    });
    expect(ok(percentChange(n('80000'), n('68000')))).toMatchObject({
      value: '−15%',
      direction: 'decrease',
      details: ['Difference (B − A): −12,000'],
    });
    expect(ok(percentChange(n('-50'), n('-25')))).toMatchObject({
      value: '50%',
      direction: 'increase',
    });
    expect(ok(percentChange(n('10'), n('10'))).direction).toBe('none');
    expect(percentChange(n('0'), n('5')).ok).toBe(false);
  });

  it('4. add or subtract a percentage', () => {
    expect(ok(applyPercent(n('250000'), n('10'), 'subtract'))).toMatchObject({
      value: '225,000',
      formula: '250,000 × (1 − 10 ÷ 100) = 225,000',
      details: ['Amount saved: 25,000'],
    });
    expect(ok(applyPercent(n('100000'), n('5'), 'add'))).toMatchObject({
      value: '105,000',
      details: ['Amount added: 5,000'],
    });
    expect(applyPercent(n('100'), n('-5'), 'add').ok).toBe(false);
  });

  it('5. reverse percentage, with the −100% guard', () => {
    expect(ok(reversePercent(n('105000'), n('5'), 'add'))).toMatchObject({
      value: '100,000',
      formula: '105,000 ÷ (1 + 5 ÷ 100) = 100,000',
      details: ['Tax / markup included: 5,000'],
    });
    expect(ok(reversePercent(n('225000'), n('10'), 'subtract'))).toMatchObject({
      value: '250,000',
      details: ['Discount given: 25,000'],
    });
    expect(ok(reversePercent(n('100'), n('3'), 'add')).value).toBe('≈ 97.08737864');
    expect(reversePercent(n('500'), n('100'), 'subtract')).toEqual({
      ok: false,
      error: 'A 100% discount leaves nothing, so the original amount can’t be found.',
    });
    expect(reversePercent(n('500'), n('120'), 'subtract')).toEqual({
      ok: false,
      error: 'A discount can’t be more than 100%.',
    });
  });

  it('is exact where floating point is not', () => {
    expect(ok(percentOf(n('100'), n('0.3'))).value).toBe('0.3');
    expect(ok(applyPercent(n('19.99'), n('7'), 'add')).value).toBe('21.3893');
  });
});

import {
  add,
  compare,
  dec,
  div,
  isNegative,
  isZero,
  mul,
  parseDecimal,
  type Rational,
  sub,
  toFixedString,
} from '@/utils/rational';

/**
 * Percentage maths on exact rationals — no floating point anywhere, so 0.1 + 0.2 is 0.3 and
 * results only round when they are displayed.
 */

const HUNDRED = dec('100');
const ONE = dec('1');
const ZERO = dec('0');

/* --------------------------------------------------------------------------- formatting */

/** Most fraction digits shown; longer (or repeating) decimals are rounded and marked "≈". */
export const MAX_FRACTION_DIGITS = 8;

function isTerminatingWithin(value: Rational, digits: number): boolean {
  let d = value.d;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    twos += 1;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    fives += 1;
  }
  return d === 1n && Math.max(twos, fives) <= digits;
}

export interface Formatted {
  /** Grouped for display, e.g. "37,500" or "≈ 33.33333333". */
  display: string;
  /** Plain number for copying, e.g. "37500" or "33.33333333". */
  plain: string;
  exact: boolean;
}

const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: MAX_FRACTION_DIGITS });

export function formatNumber(value: Rational): Formatted {
  const exact = isTerminatingWithin(value, MAX_FRACTION_DIGITS);
  const plain = toFixedString(value, MAX_FRACTION_DIGITS);
  const display = grouped.format(plain as Intl.StringNumericLiteral).replace('-', '−');
  return { display: exact ? display : `≈ ${display}`, plain, exact };
}

/** Display without the "≈" marker (for numbers inside a formula). */
const show = (value: Rational) => formatNumber(value).display.replace('≈ ', '');

/* --------------------------------------------------------------------------- inputs */

export type Field = { value: Rational; error: null } | { value: null; error: string };

/** Parse a field (separators and Myanmar digits allowed). Blank and junk are errors. */
export function parseField(text: string, { allowNegative = true } = {}): Field {
  if (text.trim() === '') return { value: null, error: 'Enter a number.' };
  const value = parseDecimal(text);
  if (!value) return { value: null, error: 'Enter a number, e.g. 1,250.5 or ၁၂၅၀.' };
  if (!allowNegative && isNegative(value)) return { value: null, error: 'Use a positive number.' };
  return { value, error: null };
}

/* --------------------------------------------------------------------------- results */

export interface Result {
  value: Rational;
  /** Unit shown after the value ("%" or ""). */
  unit: '%' | '';
  formula: string;
  details: readonly { label: string; value: Rational; unit?: '%' | '' }[];
  direction?: 'increase' | 'decrease' | 'none';
}

export type Outcome = { ok: true; result: Result } | { ok: false; error: string };

/** 1. What is X% of Y? → Y × X ÷ 100. */
export function percentOf(percent: Rational, base: Rational): Outcome {
  const value = div(mul(base, percent), HUNDRED);
  return {
    ok: true,
    result: {
      value,
      unit: '',
      formula: `${show(base)} × ${show(percent)} ÷ 100 = ${show(value)}`,
      details: [],
    },
  };
}

/** 2. X is what % of Y? → X ÷ Y × 100. */
export function percentRatio(part: Rational, whole: Rational): Outcome {
  if (isZero(whole))
    return { ok: false, error: 'The total can’t be 0 — nothing is a percentage of zero.' };
  const value = mul(div(part, whole), HUNDRED);
  return {
    ok: true,
    result: {
      value,
      unit: '%',
      formula: `${show(part)} ÷ ${show(whole)} × 100 = ${show(value)}%`,
      details: [],
    },
  };
}

/** 3. Change from A to B → (B − A) ÷ |A| × 100, plus the difference B − A. */
export function percentChange(from: Rational, to: Rational): Outcome {
  if (isZero(from)) return { ok: false, error: 'Can’t measure a percentage change from 0.' };
  const difference = sub(to, from);
  const magnitude = isNegative(from) ? mul(from, dec('-1')) : from;
  const value = mul(div(difference, magnitude), HUNDRED);
  const sign = compare(difference, ZERO);
  return {
    ok: true,
    result: {
      value,
      unit: '%',
      formula: `(${show(to)} − ${show(from)}) ÷ ${show(magnitude)} × 100 = ${show(value)}%`,
      details: [{ label: 'Difference (B − A)', value: difference }],
      direction: sign > 0 ? 'increase' : sign < 0 ? 'decrease' : 'none',
    },
  };
}

export type Sign = 'add' | 'subtract';

function factor(percent: Rational, sign: Sign): Rational {
  const share = div(percent, HUNDRED);
  return sign === 'add' ? add(ONE, share) : sub(ONE, share);
}

const signSymbol = (sign: Sign) => (sign === 'add' ? '+' : '−');

/** 4. Amount ± P% → Amount × (1 ± P ÷ 100), plus the amount added or saved. */
export function applyPercent(amount: Rational, percent: Rational, sign: Sign): Outcome {
  if (isNegative(percent))
    return { ok: false, error: 'Use a positive percentage and pick + or −.' };
  const value = mul(amount, factor(percent, sign));
  const change = div(mul(amount, percent), HUNDRED);
  return {
    ok: true,
    result: {
      value,
      unit: '',
      formula: `${show(amount)} × (1 ${signSymbol(sign)} ${show(percent)} ÷ 100) = ${show(value)}`,
      details: [{ label: sign === 'add' ? 'Amount added' : 'Amount saved', value: change }],
    },
  };
}

/**
 * 5. Reverse: the original amount before ±P% → Final ÷ (1 ± P ÷ 100), plus the tax or discount
 * included in the final amount.
 */
export function reversePercent(final: Rational, percent: Rational, sign: Sign): Outcome {
  if (isNegative(percent))
    return { ok: false, error: 'Use a positive percentage and pick + or −.' };
  const f = factor(percent, sign);
  if (isZero(f)) {
    return {
      ok: false,
      error: 'A 100% discount leaves nothing, so the original amount can’t be found.',
    };
  }
  if (isNegative(f)) return { ok: false, error: 'A discount can’t be more than 100%.' };
  const value = div(final, f);
  const difference = sign === 'add' ? sub(final, value) : sub(value, final);
  return {
    ok: true,
    result: {
      value,
      unit: '',
      formula: `${show(final)} ÷ (1 ${signSymbol(sign)} ${show(percent)} ÷ 100) = ${show(value)}`,
      details: [
        { label: sign === 'add' ? 'Tax / markup included' : 'Discount given', value: difference },
      ],
    },
  };
}

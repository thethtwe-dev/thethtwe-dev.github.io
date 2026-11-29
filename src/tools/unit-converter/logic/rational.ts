/**
 * Exact rational arithmetic on BigInt, so conversions never show binary floating-point
 * artifacts (0.1 + 0.2 → 0.30000000000000004). Values are always reduced with a positive
 * denominator.
 */
export interface Rational {
  readonly n: bigint;
  readonly d: bigint;
}

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

export function rational(n: bigint, d = 1n): Rational {
  if (d === 0n) throw new RangeError('Division by zero');
  const sign = d < 0n ? -1n : 1n;
  const divisor = gcd(n, d) || 1n;
  return { n: (sign * n) / divisor, d: (sign * d) / divisor };
}

export const ZERO = rational(0n);
export const ONE = rational(1n);

export const add = (a: Rational, b: Rational) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rational, b: Rational) => rational(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rational, b: Rational) => rational(a.n * b.n, a.d * b.d);
export const div = (a: Rational, b: Rational) => rational(a.n * b.d, a.d * b.n);
export const compare = (a: Rational, b: Rational) => {
  const difference = a.n * b.d - b.n * a.d;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
};
export const isNegative = (a: Rational) => a.n < 0n;
export const isZero = (a: Rational) => a.n === 0n;
export const isInteger = (a: Rational) => a.d === 1n;
export const fromInt = (value: number | bigint) => rational(BigInt(value));

/** Floor division towards −∞. */
export function floor(a: Rational): bigint {
  const q = a.n / a.d;
  return a.n < 0n && q * a.d !== a.n ? q - 1n : q;
}

const MYANMAR_DIGIT_ZERO = 0x1040;

/** Myanmar digits ၀–၉ → ASCII digits. */
export function normalizeDigits(text: string): string {
  return text.replace(/[\u1040-\u1049]/g, (digit) =>
    String((digit.codePointAt(0) ?? MYANMAR_DIGIT_ZERO) - MYANMAR_DIGIT_ZERO),
  );
}

const DECIMAL = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d{1,2}))?$/i;

/**
 * Parse a decimal string exactly: optional sign, thousands separators (`,`, `_`, spaces),
 * fraction, exponent (`1.5e3`), and Myanmar digits. Returns null for anything else.
 */
export function parseDecimal(input: string): Rational | null {
  const text = normalizeDigits(input.trim()).replace(/[,_\s]/g, '');
  const match = DECIMAL.exec(text);
  if (!match) return null;
  const [, sign = '', whole = '', fraction = '', exponentText = '0'] = match;
  if (whole === '' && fraction === '') return null;
  const digits = BigInt(`${whole}${fraction}` || '0');
  const exponent = Number(exponentText) - fraction.length;
  const value =
    exponent >= 0
      ? rational(digits * 10n ** BigInt(exponent))
      : rational(digits, 10n ** BigInt(-exponent));
  return sign === '-' ? rational(-value.n, value.d) : value;
}

/** Exact constant from a decimal literal string (throws on a typo, at module load). */
export function dec(text: string): Rational {
  const value = parseDecimal(text);
  if (!value) throw new Error(`Invalid decimal constant: ${text}`);
  return value;
}

/**
 * Round to `digits` fractional digits, half away from zero, and return a plain decimal string
 * (`"-12.5"`, `"0.0001"`), without trailing zeros.
 */
export function toFixedString(value: Rational, digits: number): string {
  const scale = 10n ** BigInt(digits);
  const negative = value.n < 0n;
  const absolute = negative ? -value.n : value.n;
  const scaled = absolute * scale;
  let units = scaled / value.d;
  if ((scaled % value.d) * 2n >= value.d) units += 1n;
  const integer = units / scale;
  let fraction = (units % scale).toString().padStart(digits, '0').replace(/0+$/, '');
  if (digits === 0) fraction = '';
  const body = fraction === '' ? integer.toString() : `${integer.toString()}.${fraction}`;
  return negative && units !== 0n ? `-${body}` : body;
}

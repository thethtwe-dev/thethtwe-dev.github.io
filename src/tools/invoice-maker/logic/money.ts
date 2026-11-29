import { mul, parseDecimal, type Rational, rational, toFixedString } from '@/utils/rational';

export type CurrencyCode = 'MMK' | 'USD' | 'THB' | 'SGD' | 'EUR' | 'GBP' | 'JPY';

export interface CurrencyInfo {
  label: string;
  /** Printed before the amount ("Ks " has a space; "$" does not). */
  prefix: string;
  /** Minor-unit digits: 0 for MMK and JPY, 2 for the rest. */
  decimals: number;
}

export const CURRENCIES: Readonly<Record<CurrencyCode, CurrencyInfo>> = {
  MMK: { label: 'MMK (Ks)', prefix: 'Ks ', decimals: 0 },
  USD: { label: 'USD ($)', prefix: '$', decimals: 2 },
  THB: { label: 'THB (฿)', prefix: '฿', decimals: 2 },
  SGD: { label: 'SGD (S$)', prefix: 'S$', decimals: 2 },
  EUR: { label: 'EUR (€)', prefix: '€', decimals: 2 },
  GBP: { label: 'GBP (£)', prefix: '£', decimals: 2 },
  JPY: { label: 'JPY (¥)', prefix: '¥', decimals: 0 },
};

export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && Object.hasOwn(CURRENCIES, value);
}

/**
 * Round an exact amount to whole minor units (cents, or kyat for MMK), half away from zero —
 * the usual commercial rounding. Returns an integer count of minor units.
 */
export function toMinorUnits(amount: Rational, decimals: number): bigint {
  const scaled = mul(amount, rational(10n ** BigInt(decimals)));
  const negative = scaled.n < 0n;
  const absolute = negative ? -scaled.n : scaled.n;
  let units = absolute / scaled.d;
  if ((absolute % scaled.d) * 2n >= scaled.d) units += 1n;
  return negative ? -units : units;
}

/** Plain decimal string for minor units: 123456n with 2 decimals → "1234.56". */
export function minorToDecimal(minor: bigint, decimals: number): string {
  const negative = minor < 0n;
  const absolute = (negative ? -minor : minor).toString().padStart(decimals + 1, '0');
  const whole = decimals === 0 ? absolute : absolute.slice(0, -decimals);
  const fraction = decimals === 0 ? '' : `.${absolute.slice(-decimals)}`;
  return `${negative ? '-' : ''}${whole}${fraction}`;
}

/** "Ks 1,500,000", "$1,234.50", "−$10.00". Exact: formats the decimal string, never a float. */
export function formatMoney(minor: bigint, currency: CurrencyCode): string {
  const { prefix, decimals } = CURRENCIES[currency];
  const number = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(minorToDecimal(minor < 0n ? -minor : minor, decimals) as Intl.StringNumericLiteral);
  return `${minor < 0n ? '−' : ''}${prefix}${number}`;
}

const PRICE_DECIMALS = 4;

/** Unit price as typed, shown with the currency's decimals (and up to 4 when it has more). */
export function formatUnitPrice(text: string, currency: CurrencyCode): string {
  const value = parseDecimal(text.trim() === '' ? '0' : text);
  if (!value) return '—';
  const { prefix, decimals } = CURRENCIES[currency];
  const number = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: Math.max(decimals, PRICE_DECIMALS),
  }).format(toFixedString(value, PRICE_DECIMALS) as Intl.StringNumericLiteral);
  return `${prefix}${number}`;
}

/** Quantity as typed, grouped, up to 4 decimals ("1,250", "1.5"). */
export function formatQuantity(text: string): string {
  const value = parseDecimal(text.trim() === '' ? '0' : text);
  if (!value) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: PRICE_DECIMALS }).format(
    toFixedString(value, PRICE_DECIMALS) as Intl.StringNumericLiteral,
  );
}

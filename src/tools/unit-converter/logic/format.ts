import { compare, dec, isInteger, isZero, type Rational, toFixedString } from '@/utils/rational';

/** Enough exact digits for 10 significant figures of anything above 1e-30. */
const EXACT_DIGITS = 40;
const SIGNIFICANT = 10;
const SMALL = dec('0.000001');
const LARGE = dec('1e15');

function abs(value: Rational): Rational {
  return value.n < 0n ? { n: -value.n, d: value.d } : value;
}

function exactString(value: Rational): Intl.StringNumericLiteral {
  // A plain decimal string is a valid StringNumericLiteral; Intl formats it without converting
  // to a binary float, so no precision is lost.
  return toFixedString(value, EXACT_DIGITS) as Intl.StringNumericLiteral;
}

const grouped = new Intl.NumberFormat('en-US', { maximumSignificantDigits: SIGNIFICANT });
const groupedInteger = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const scientific = new Intl.NumberFormat('en-US', {
  notation: 'scientific',
  maximumSignificantDigits: SIGNIFICANT,
});
const plain = new Intl.NumberFormat('en-US', {
  maximumSignificantDigits: SIGNIFICANT,
  useGrouping: false,
});
const plainInteger = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
  useGrouping: false,
});

function needsScientific(value: Rational): boolean {
  if (isZero(value) || isInteger(value)) return false;
  const magnitude = abs(value);
  return compare(magnitude, SMALL) < 0 || compare(magnitude, LARGE) >= 0;
}

/**
 * Display a result: exact integers in full (1,099,511,627,776), other values to 10 significant
 * figures (222.967296, 0.05509641873), and scientific notation for very small/large non-integers.
 */
export function formatValue(value: Rational): string {
  if (isInteger(value)) return groupedInteger.format(exactString(value));
  return (needsScientific(value) ? scientific : grouped).format(exactString(value));
}

/** The same value without thousands separators, for copying into other apps and inputs. */
export function plainValue(value: Rational): string {
  if (isInteger(value)) return plainInteger.format(exactString(value));
  if (needsScientific(value)) return scientific.format(exactString(value)).replace('E', 'e');
  return plain.format(exactString(value));
}

/** Money with a fixed maximum of fraction digits (e.g. MMK prices per yway). */
export function formatAmount(value: Rational, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits }).format(
    toFixedString(value, maximumFractionDigits) as Intl.StringNumericLiteral,
  );
}

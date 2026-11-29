/**
 * Instants are epoch **nanoseconds** as `bigint`, so 16-digit µs and 19-digit ns timestamps
 * (beyond Number's 2^53) stay exact. `Date` is only used for calendar formatting.
 */
export type Instant = bigint;

export const NS_PER = {
  s: 1_000_000_000n,
  ms: 1_000_000n,
  us: 1_000n,
  ns: 1n,
} as const;

export type TimestampUnit = keyof typeof NS_PER;

export const UNIT_LABELS: Readonly<Record<TimestampUnit, string>> = {
  s: 'seconds',
  ms: 'milliseconds',
  us: 'microseconds',
  ns: 'nanoseconds',
};

/** `Date` supports ±8.64e15 ms (±275,760 years around 1970). */
export const MAX_EPOCH_MS = 8.64e15;

/** Floor division for bigint (rounds toward −∞, like Unix time for negative values). */
export function floorDiv(a: bigint, b: bigint): bigint {
  const quotient = a / b;
  return a % b !== 0n && a < 0n !== b < 0n ? quotient - 1n : quotient;
}

/** Whole milliseconds since the epoch (floored). */
export function toEpochMs(instant: Instant): number {
  return Number(floorDiv(instant, NS_PER.ms));
}

export function fromEpochMs(ms: number): Instant {
  return BigInt(Math.floor(ms)) * NS_PER.ms;
}

/** Whether a JavaScript `Date` can represent the instant. */
export function isRepresentable(instant: Instant): boolean {
  return Math.abs(toEpochMs(instant)) <= MAX_EPOCH_MS;
}

/** Whole units since the epoch, floored (e.g. Unix seconds). */
export function toUnit(instant: Instant, unit: TimestampUnit): bigint {
  return floorDiv(instant, NS_PER[unit]);
}

/** Exact decimal string of `value / divisor` (e.g. nanoseconds → "1.5" seconds). */
export function formatExactDecimal(value: bigint, divisor: bigint): string {
  const negative = value < 0n;
  const magnitude = negative ? -value : value;
  const whole = magnitude / divisor;
  const remainder = magnitude % divisor;
  let text = whole.toString();
  if (remainder !== 0n) {
    const digits = divisor.toString().length - 1;
    text += `.${remainder.toString().padStart(digits, '0').replace(/0+$/, '')}`;
  }
  return negative && value !== 0n ? `-${text}` : text;
}

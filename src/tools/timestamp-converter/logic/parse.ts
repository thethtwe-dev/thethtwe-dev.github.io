import { type Instant, isRepresentable, NS_PER, type TimestampUnit } from './instant';

export type UnitOverride = 'auto' | TimestampUnit;

export type DetectedFormat =
  | { kind: 'unix'; unit: TimestampUnit; auto: boolean; ambiguous: boolean; digits: number }
  | { kind: 'iso'; zone: 'utc' | 'offset' | 'local' | 'date-only' }
  | { kind: 'rfc2822' }
  | { kind: 'date-string' };

export type ParseResult =
  { ok: true; instant: Instant; format: DetectedFormat } | { ok: false; error: string };

const NUMBER_PATTERN = /^([+-]?)(\d+)(?:\.(\d+))?$/;
const ISO_PATTERN =
  /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?)?$/i;
const RFC2822_PATTERN =
  /^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s*)?\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{2,4}\s+\d{2}:\d{2}(?::\d{2})?\s+(?:[+-]\d{4}|UT|UTC|GMT|[ECMP][SD]T|Z)$/i;

const OUT_OF_RANGE = 'Out of range for JavaScript dates (about ±275,760 years from 1970).';

/**
 * Unit from the number of integer digits: ≤11 seconds, 12–14 ms, 15–17 µs, ≥18 ns
 * (10 / 13 / 16 / 19 digits for present-day timestamps).
 */
export function detectUnit(integerDigits: number): TimestampUnit {
  if (integerDigits <= 11) return 's';
  if (integerDigits <= 14) return 'ms';
  if (integerDigits <= 17) return 'us';
  return 'ns';
}

/** Epoch ms for a UTC calendar date, valid for years 0–99 too (Date.UTC maps those to 19xx). */
export function utcEpochMs(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
): number {
  const date = new Date(Date.UTC(2000, month - 1, day, hour, minute, second));
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime();
}

/** Epoch ms for a wall-clock time in the runtime's local time zone (years 0–99 safe). */
export function localEpochMs(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
): number {
  const date = new Date(2000, month - 1, day, hour, minute, second);
  date.setFullYear(year, month - 1, day);
  return date.getTime();
}

function parseUnix(
  sign: string,
  integer: string,
  fraction: string | undefined,
  override: UnitOverride,
): ParseResult {
  const digits = integer.replace(/^0+(?=\d)/, '').length;
  const unit = override === 'auto' ? detectUnit(digits) : override;
  const scale = NS_PER[unit];
  let instant = BigInt(integer) * scale;
  if (fraction) {
    const scaleDigits = scale.toString().length - 1;
    const kept = fraction.slice(0, scaleDigits).padEnd(scaleDigits, '0');
    if (scaleDigits > 0) instant += BigInt(kept);
  }
  if (sign === '-') instant = -instant;
  if (!isRepresentable(instant)) return { ok: false, error: OUT_OF_RANGE };
  return {
    ok: true,
    instant,
    format: {
      kind: 'unix',
      unit,
      auto: override === 'auto',
      ambiguous: override === 'auto' && digits < 10,
      digits,
    },
  };
}

function parseIso(match: RegExpExecArray): ParseResult {
  const [
    ,
    yearText = '',
    monthText = '',
    dayText = '',
    hourText,
    minuteText,
    secondText,
    fractionText,
    zoneText,
  ] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText ?? 0);
  const minute = Number(minuteText ?? 0);
  const second = Number(secondText ?? 0);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return { ok: false, error: 'That date or time is out of range.' };
  }
  // Reject impossible days such as 2026-02-30.
  const check = new Date(utcEpochMs(year, month, day));
  if (check.getUTCDate() !== day)
    return { ok: false, error: `${yearText}-${monthText} has no day ${dayText}.` };

  const fractionNs = BigInt((fractionText ?? '').padEnd(9, '0') || '0');
  let epochMs: number;
  let zone: 'utc' | 'offset' | 'local' | 'date-only';
  if (hourText === undefined) {
    // Date-only ISO strings are UTC midnight (ECMAScript semantics).
    epochMs = utcEpochMs(year, month, day);
    zone = 'date-only';
  } else if (zoneText === undefined) {
    epochMs = localEpochMs(year, month, day, hour, minute, second);
    zone = 'local';
  } else if (zoneText.toUpperCase() === 'Z') {
    epochMs = utcEpochMs(year, month, day, hour, minute, second);
    zone = 'utc';
  } else {
    const offset = /^([+-])(\d{2}):?(\d{2})?$/.exec(zoneText);
    const offsetMinutes = offset
      ? (Number(offset[2]) * 60 + Number(offset[3] ?? 0)) * (offset[1] === '-' ? -1 : 1)
      : 0;
    epochMs = utcEpochMs(year, month, day, hour, minute, second) - offsetMinutes * 60_000;
    zone = 'offset';
  }
  const instant = BigInt(epochMs) * NS_PER.ms + fractionNs;
  if (!Number.isFinite(epochMs) || !isRepresentable(instant))
    return { ok: false, error: OUT_OF_RANGE };
  return { ok: true, instant, format: { kind: 'iso', zone } };
}

/**
 * Parse a Unix timestamp (s / ms / µs / ns, auto-detected by digit count unless overridden;
 * negative and fractional values allowed), an ISO 8601 string, or an RFC 2822 / other date
 * string understood by the browser.
 */
export function parseTimestamp(input: string, override: UnitOverride = 'auto'): ParseResult {
  const text = input.trim();
  if (text === '') return { ok: false, error: '' };

  const number = NUMBER_PATTERN.exec(text.replace(/[_\s]/g, ''));
  if (number) return parseUnix(number[1] ?? '', number[2] ?? '0', number[3], override);

  const iso = ISO_PATTERN.exec(text);
  if (iso) return parseIso(iso);

  const parsed = Date.parse(text);
  if (Number.isNaN(parsed)) {
    return { ok: false, error: 'Not a Unix timestamp, ISO 8601 string or recognisable date.' };
  }
  const instant = BigInt(parsed) * NS_PER.ms;
  return {
    ok: true,
    instant,
    format: { kind: RFC2822_PATTERN.test(text) ? 'rfc2822' : 'date-string' },
  };
}

/** Short human description of what was detected. */
export function describeFormat(format: DetectedFormat): string {
  switch (format.kind) {
    case 'unix': {
      const unit = { s: 'seconds', ms: 'milliseconds', us: 'microseconds', ns: 'nanoseconds' }[
        format.unit
      ];
      return format.auto
        ? `Unix ${unit} (auto-detected · ${format.digits} digits)`
        : `Unix ${unit}`;
    }
    case 'iso':
      return {
        utc: 'ISO 8601 (UTC)',
        offset: 'ISO 8601 (with offset)',
        local: 'ISO 8601 without offset → your local time',
        'date-only': 'ISO 8601 date → midnight UTC',
      }[format.zone];
    case 'rfc2822':
      return 'RFC 2822 date';
    case 'date-string':
      return 'Date string (parsed by your browser)';
  }
}

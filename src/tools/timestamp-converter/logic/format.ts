import { formatRelative } from '@/utils/time';

import { type Instant, toEpochMs, toUnit } from './instant';

export interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
  /** 0 = Sunday. */
  weekday: number;
  /** Offset from UTC in seconds (e.g. +23400 for Asia/Yangon). */
  offsetSeconds: number;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const formatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      era: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      weekday: 'short',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** Calendar fields of an instant in an IANA time zone (proleptic Gregorian, astronomical years). */
export function wallClock(epochMs: number, timeZone: string): WallClock {
  const parts = Object.fromEntries(
    partsFormatter(timeZone)
      .formatToParts(epochMs)
      .map((part) => [part.type, part.value]),
  ) as Partial<Record<Intl.DateTimeFormatPartTypes, string>>;
  const rawYear = Number(parts.year);
  const year = parts.era === 'BC' || parts.era === 'B' ? 1 - rawYear : rawYear;
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute);
  const second = Number(parts.second);
  const millisecond = ((epochMs % 1000) + 1000) % 1000;

  const asUtc = new Date(Date.UTC(2000, month - 1, day, hour, minute, second));
  asUtc.setUTCFullYear(year, month - 1, day);
  const offsetSeconds = Math.round((asUtc.getTime() - (epochMs - millisecond)) / 1000);
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    millisecond,
    weekday: WEEKDAYS.indexOf((parts.weekday ?? 'Sun') as (typeof WEEKDAYS)[number]),
    offsetSeconds,
  };
}

const pad = (value: number, width = 2) => String(value).padStart(width, '0');

/** ISO 8601 year: 4 digits for 0000–9999, otherwise signed 6 digits. */
export function formatIsoYear(year: number): string {
  if (year >= 0 && year <= 9999) return pad(year, 4);
  return `${year < 0 ? '-' : '+'}${pad(Math.abs(year), 6)}`;
}

/** `+06:30`, `-05:00`, `+00:00` (seconds appended for historical LMT offsets). */
export function formatOffset(offsetSeconds: number, { colon = true } = {}): string {
  const sign = offsetSeconds < 0 ? '-' : '+';
  const total = Math.abs(offsetSeconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const separator = colon ? ':' : '';
  return `${sign}${pad(hours)}${separator}${pad(minutes)}${seconds ? `${separator}${pad(seconds)}` : ''}`;
}

const date = (clock: WallClock) =>
  `${formatIsoYear(clock.year)}-${pad(clock.month)}-${pad(clock.day)}`;
const time = (clock: WallClock) => `${pad(clock.hour)}:${pad(clock.minute)}:${pad(clock.second)}`;

/** ISO 8601 with milliseconds: `Z` for UTC, numeric offset for any other zone. */
export function formatIso(epochMs: number, timeZone = 'UTC'): string {
  if (timeZone === 'UTC') return new Date(epochMs).toISOString();
  const clock = wallClock(epochMs, timeZone);
  return `${date(clock)}T${time(clock)}.${pad(clock.millisecond, 3)}${formatOffset(clock.offsetSeconds)}`;
}

/** RFC 2822, e.g. `Sun, 29 Nov 2026 19:00:00 +0700`. */
export function formatRfc2822(epochMs: number, timeZone = 'UTC'): string {
  const clock = wallClock(epochMs, timeZone);
  const month = MONTHS[clock.month - 1] ?? 'Jan';
  const weekday = WEEKDAYS[clock.weekday] ?? 'Sun';
  return `${weekday}, ${pad(clock.day)} ${month} ${formatIsoYear(clock.year)} ${time(clock)} ${formatOffset(clock.offsetSeconds, { colon: false })}`;
}

/** SQL `DATETIME` literal, `YYYY-MM-DD HH:mm:ss`. */
export function formatSql(epochMs: number, timeZone = 'UTC'): string {
  const clock = wallClock(epochMs, timeZone);
  return `${date(clock)} ${time(clock)}`;
}

/** Value for `<input type="datetime-local" step="1">`, or `''` outside years 1–9999. */
export function toDateTimeLocalValue(epochMs: number, timeZone: string): string {
  const clock = wallClock(epochMs, timeZone);
  if (clock.year < 1 || clock.year > 9999) return '';
  return `${date(clock)}T${time(clock)}`;
}

export interface FormattedInstant {
  unixSeconds: string;
  unixMilliseconds: string;
  unixMicroseconds: string;
  isoUtc: string;
  isoLocal: string;
  rfc2822: string;
  sqlUtc: string;
  relative: string;
}

export function formatInstant(
  instant: Instant,
  { timeZone, nowMs, locale }: { timeZone: string; nowMs: number; locale?: string },
): FormattedInstant {
  const epochMs = toEpochMs(instant);
  return {
    unixSeconds: toUnit(instant, 's').toString(),
    unixMilliseconds: toUnit(instant, 'ms').toString(),
    unixMicroseconds: toUnit(instant, 'us').toString(),
    isoUtc: formatIso(epochMs, 'UTC'),
    isoLocal: formatIso(epochMs, timeZone),
    rfc2822: formatRfc2822(epochMs, timeZone),
    sqlUtc: formatSql(epochMs, 'UTC'),
    relative: formatRelative(epochMs, nowMs, locale),
  };
}

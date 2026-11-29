import { formatOffset, wallClock } from './format';
import { utcEpochMs } from './parse';

export const DEFAULT_TIME_ZONES = [
  'UTC',
  'Asia/Yangon',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
] as const;

/** Used when `Intl.supportedValuesOf` is unavailable. */
const FALLBACK_TIME_ZONES = [
  'UTC',
  'Africa/Cairo',
  'Africa/Johannesburg',
  'Africa/Lagos',
  'Africa/Nairobi',
  'America/Anchorage',
  'America/Argentina/Buenos_Aires',
  'America/Bogota',
  'America/Chicago',
  'America/Denver',
  'America/Halifax',
  'America/Los_Angeles',
  'America/Mexico_City',
  'America/New_York',
  'America/Phoenix',
  'America/Sao_Paulo',
  'America/Toronto',
  'Asia/Bangkok',
  'Asia/Dhaka',
  'Asia/Dubai',
  'Asia/Ho_Chi_Minh',
  'Asia/Hong_Kong',
  'Asia/Jakarta',
  'Asia/Karachi',
  'Asia/Kathmandu',
  'Asia/Kolkata',
  'Asia/Kuala_Lumpur',
  'Asia/Manila',
  'Asia/Seoul',
  'Asia/Shanghai',
  'Asia/Singapore',
  'Asia/Taipei',
  'Asia/Tehran',
  'Asia/Tokyo',
  'Asia/Yangon',
  'Atlantic/Reykjavik',
  'Australia/Adelaide',
  'Australia/Brisbane',
  'Australia/Perth',
  'Australia/Sydney',
  'Europe/Amsterdam',
  'Europe/Berlin',
  'Europe/Istanbul',
  'Europe/London',
  'Europe/Madrid',
  'Europe/Moscow',
  'Europe/Paris',
  'Europe/Rome',
  'Pacific/Auckland',
  'Pacific/Honolulu',
];

export function isValidTimeZone(timeZone: string): boolean {
  if (timeZone.trim() === '') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * ICU/CLDR reports some zones by legacy names (`Asia/Rangoon`, `Asia/Calcutta`, …), both in
 * `Intl.supportedValuesOf` and in `resolvedOptions().timeZone`. Map them to current IANA names
 * so people can find "Yangon" or "Kyiv".
 */
const LEGACY_TIME_ZONES: Readonly<Record<string, string>> = {
  'Africa/Asmera': 'Africa/Asmara',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
  'America/Catamarca': 'America/Argentina/Catamarca',
  'America/Coral_Harbour': 'America/Atikokan',
  'America/Cordoba': 'America/Argentina/Cordoba',
  'America/Godthab': 'America/Nuuk',
  'America/Indianapolis': 'America/Indiana/Indianapolis',
  'America/Jujuy': 'America/Argentina/Jujuy',
  'America/Louisville': 'America/Kentucky/Louisville',
  'America/Mendoza': 'America/Argentina/Mendoza',
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Europe/Kiev': 'Europe/Kyiv',
  'Pacific/Enderbury': 'Pacific/Kanton',
  'Pacific/Ponape': 'Pacific/Pohnpei',
  'Pacific/Truk': 'Pacific/Chuuk',
};

/** Current IANA name for a zone (unchanged if it isn't a known legacy alias). */
export function modernTimeZoneName(timeZone: string): string {
  const modern = Object.hasOwn(LEGACY_TIME_ZONES, timeZone)
    ? LEGACY_TIME_ZONES[timeZone]
    : undefined;
  return modern !== undefined && isValidTimeZone(modern) ? modern : timeZone;
}

/** All IANA zones the browser knows (current names, always including `UTC`), sorted. */
export function listTimeZones(): string[] {
  let zones: string[];
  try {
    zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
  } catch {
    zones = [];
  }
  if (zones.length === 0) zones = FALLBACK_TIME_ZONES;
  return [...new Set(['UTC', ...zones.map(modernTimeZoneName)])].sort();
}

/** The runtime's local IANA zone, by its current name (falls back to UTC). */
export function localTimeZone(): string {
  try {
    return modernTimeZoneName(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  } catch {
    return 'UTC';
  }
}

/** Local zone first, then the curated defaults (deduplicated). */
export function initialTimeZones(local: string): string[] {
  return [...new Set([local, ...DEFAULT_TIME_ZONES])];
}

/** `Asia/Ho_Chi_Minh` → `Ho Chi Minh`. */
export function cityName(timeZone: string): string {
  return (timeZone.split('/').pop() ?? timeZone).replace(/_/g, ' ');
}

export interface ZoneRow {
  timeZone: string;
  city: string;
  offset: string;
  /** e.g. `Sun, 29 Nov 2026`. */
  date: string;
  /** `HH:mm:ss`. */
  time: string;
  /** Calendar-day difference from the reference zone (−1, 0, +1). */
  dayShift: number;
}

const DATE_FORMATS = new Map<string, Intl.DateTimeFormat>();

function dateFormat(timeZone: string): Intl.DateTimeFormat {
  let format = DATE_FORMATS.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    DATE_FORMATS.set(timeZone, format);
  }
  return format;
}

/** Days since the epoch for a calendar date (comparable across years). */
const dayNumber = (clock: { year: number; month: number; day: number }) =>
  Math.round(utcEpochMs(clock.year, clock.month, clock.day) / 86_400_000);

export function describeZone(epochMs: number, timeZone: string, referenceZone: string): ZoneRow {
  const clock = wallClock(epochMs, timeZone);
  const reference = wallClock(epochMs, referenceZone);
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    timeZone,
    city: cityName(timeZone),
    offset: `UTC${formatOffset(clock.offsetSeconds)}`,
    date: dateFormat(timeZone).format(epochMs).replace(/,/g, ''),
    time: `${pad(clock.hour)}:${pad(clock.minute)}:${pad(clock.second)}`,
    dayShift: Math.sign(dayNumber(clock) - dayNumber(reference)),
  };
}

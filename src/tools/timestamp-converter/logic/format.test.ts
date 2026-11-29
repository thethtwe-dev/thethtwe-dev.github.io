import { describe, expect, it } from 'vitest';

import { difference } from './difference';
import {
  formatInstant,
  formatIso,
  formatIsoYear,
  formatOffset,
  formatRfc2822,
  formatSql,
  toDateTimeLocalValue,
  wallClock,
} from './format';
import { NS_PER } from './instant';
import { utcEpochMs } from './parse';
import {
  cityName,
  DEFAULT_TIME_ZONES,
  describeZone,
  initialTimeZones,
  isValidTimeZone,
  listTimeZones,
  modernTimeZoneName,
} from './timezones';

const MS = Date.UTC(2026, 10, 29, 12, 0, 0); // Sun 2026-11-29 12:00:00Z

describe('wallClock', () => {
  it('resolves calendar fields and offsets in IANA zones', () => {
    expect(wallClock(MS, 'Asia/Yangon')).toMatchObject({
      year: 2026,
      month: 11,
      day: 29,
      hour: 18,
      minute: 30,
      offsetSeconds: 6.5 * 3600,
      weekday: 0,
    });
    expect(wallClock(MS, 'America/New_York').offsetSeconds).toBe(-5 * 3600);
    expect(wallClock(Date.UTC(2026, 6, 1), 'America/New_York').offsetSeconds).toBe(-4 * 3600);
  });

  it('handles negative epochs and BC years', () => {
    expect(wallClock(-1, 'UTC')).toMatchObject({
      year: 1969,
      month: 12,
      day: 31,
      second: 59,
      millisecond: 999,
    });
    expect(wallClock(utcEpochMs(-100, 1, 1), 'UTC').year).toBe(-100);
  });
});

describe('formatters', () => {
  it('formats ISO 8601 in UTC and with numeric offsets', () => {
    expect(formatIso(MS)).toBe('2026-11-29T12:00:00.000Z');
    expect(formatIso(MS + 7, 'Asia/Yangon')).toBe('2026-11-29T18:30:00.007+06:30');
    expect(formatIso(MS, 'Europe/London')).toBe('2026-11-29T12:00:00.000+00:00');
    expect(formatIso(-1)).toBe('1969-12-31T23:59:59.999Z');
  });

  it('formats RFC 2822 and SQL datetimes', () => {
    expect(formatRfc2822(MS, 'UTC')).toBe('Sun, 29 Nov 2026 12:00:00 +0000');
    expect(formatRfc2822(MS, 'Asia/Yangon')).toBe('Sun, 29 Nov 2026 18:30:00 +0630');
    expect(formatRfc2822(MS, 'America/Los_Angeles')).toBe('Sun, 29 Nov 2026 04:00:00 -0800');
    expect(formatSql(MS)).toBe('2026-11-29 12:00:00');
  });

  it('formats years and offsets', () => {
    expect(formatIsoYear(50)).toBe('0050');
    expect(formatIsoYear(-1)).toBe('-000001');
    expect(formatIsoYear(12345)).toBe('+012345');
    expect(formatOffset(23400)).toBe('+06:30');
    expect(formatOffset(-18000, { colon: false })).toBe('-0500');
    expect(formatOffset(23087)).toBe('+06:24:47'); // Rangoon local mean time (pre-1920)
  });

  it('produces datetime-local values only for years 1–9999', () => {
    expect(toDateTimeLocalValue(MS, 'UTC')).toBe('2026-11-29T12:00:00');
    expect(toDateTimeLocalValue(MS, 'Asia/Tokyo')).toBe('2026-11-29T21:00:00');
    expect(toDateTimeLocalValue(utcEpochMs(12345, 1, 1), 'UTC')).toBe('');
  });

  it('formats every output for an instant', () => {
    const instant = BigInt(MS) * NS_PER.ms + 123_456n;
    expect(
      formatInstant(instant, {
        timeZone: 'Asia/Yangon',
        nowMs: MS + 2 * 3_600_000,
        locale: 'en-US',
      }),
    ).toEqual({
      unixSeconds: '1795953600',
      unixMilliseconds: '1795953600000',
      unixMicroseconds: '1795953600000123',
      isoUtc: '2026-11-29T12:00:00.000Z',
      isoLocal: '2026-11-29T18:30:00.000+06:30',
      rfc2822: 'Sun, 29 Nov 2026 18:30:00 +0630',
      sqlUtc: '2026-11-29 12:00:00',
      relative: '2 hours ago',
    });
  });
});

describe('time zones', () => {
  it('maps legacy CLDR names to current IANA names', () => {
    expect(modernTimeZoneName('Asia/Rangoon')).toBe('Asia/Yangon');
    expect(modernTimeZoneName('Asia/Calcutta')).toBe('Asia/Kolkata');
    expect(modernTimeZoneName('Europe/Kiev')).toBe('Europe/Kyiv');
    expect(modernTimeZoneName('Asia/Tokyo')).toBe('Asia/Tokyo');
    expect(modernTimeZoneName('toString')).toBe('toString');
    const zones = listTimeZones();
    expect(zones).not.toContain('Asia/Rangoon');
    expect(zones).toContain('Asia/Ho_Chi_Minh');
  });

  it('validates and lists zones (always including UTC)', () => {
    expect(isValidTimeZone('Asia/Yangon')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus_Mons')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
    const zones = listTimeZones();
    expect(zones).toContain('UTC');
    expect(zones).toContain('Asia/Yangon');
    expect([...zones].sort()).toEqual(zones);
    expect(new Set(zones).size).toBe(zones.length);
  });

  it('starts with the local zone followed by the defaults', () => {
    expect(initialTimeZones('Asia/Bangkok')).toEqual(['Asia/Bangkok', ...DEFAULT_TIME_ZONES]);
    expect(initialTimeZones('Asia/Yangon')[0]).toBe('Asia/Yangon');
    expect(initialTimeZones('Asia/Yangon')).toHaveLength(DEFAULT_TIME_ZONES.length);
  });

  it('describes zones with offsets and day shifts', () => {
    expect(cityName('America/Argentina/Buenos_Aires')).toBe('Buenos Aires');
    const late = Date.UTC(2026, 10, 29, 20);
    expect(describeZone(late, 'Asia/Yangon', 'UTC')).toMatchObject({
      offset: 'UTC+06:30',
      time: '02:30:00',
      dayShift: 1,
      city: 'Yangon',
    });
    expect(describeZone(late, 'America/Los_Angeles', 'UTC')).toMatchObject({
      time: '12:00:00',
      dayShift: 0,
    });
    expect(describeZone(Date.UTC(2026, 10, 29, 2), 'America/Los_Angeles', 'UTC').dayShift).toBe(-1);
    expect(describeZone(Date.UTC(2026, 11, 31, 20), 'Asia/Tokyo', 'UTC').dayShift).toBe(1);
  });
});

describe('difference', () => {
  it('computes exact totals and a d/h/m/s breakdown', () => {
    const a = BigInt(MS) * NS_PER.ms;
    const b = a + (((1n * 24n + 2n) * 60n + 3n) * 60n + 4n) * NS_PER.s + 250n * NS_PER.ms;
    expect(difference(a, b)).toMatchObject({
      totalSeconds: '93784.25',
      totalMilliseconds: '93784250',
      human: '1d 2h 3m 4s 250ms',
      direction: 1,
    });
  });

  it('handles reversed, equal and sub-minute differences', () => {
    const a = 10n * NS_PER.s;
    expect(difference(a, 0n)).toMatchObject({ totalSeconds: '-10', human: '10s', direction: -1 });
    expect(difference(a, a)).toMatchObject({ totalSeconds: '0', human: '0s', direction: 0 });
    expect(difference(0n, 2n * 3600n * NS_PER.s + 5n * NS_PER.s).human).toBe('2h 0m 5s');
  });
});

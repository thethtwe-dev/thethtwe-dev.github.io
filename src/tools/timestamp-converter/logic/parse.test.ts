import { describe, expect, it } from 'vitest';

import { floorDiv, formatExactDecimal, NS_PER, toEpochMs, toUnit } from './instant';
import { describeFormat, detectUnit, localEpochMs, parseTimestamp, utcEpochMs } from './parse';

const T = Date.UTC(2026, 10, 29, 12) / 1000; // 2026-11-29T12:00:00Z = 1795953600

function parsed(input: string, override?: Parameters<typeof parseTimestamp>[1]) {
  const result = parseTimestamp(input, override);
  if (!result.ok) throw new Error(`parse failed for ${input}: ${result.error}`);
  return result;
}

describe('instant helpers', () => {
  it('floors toward negative infinity', () => {
    expect(floorDiv(1999n, 1000n)).toBe(1n);
    expect(floorDiv(-1n, 1000n)).toBe(-1n);
    expect(floorDiv(-1000n, 1000n)).toBe(-1n);
    expect(floorDiv(-1001n, 1000n)).toBe(-2n);
    expect(toUnit(-1n, 's')).toBe(-1n);
  });

  it('formats exact decimals', () => {
    expect(formatExactDecimal(1_500_000_000n, NS_PER.s)).toBe('1.5');
    expect(formatExactDecimal(-1n, NS_PER.ms)).toBe('-0.000001');
    expect(formatExactDecimal(0n, NS_PER.s)).toBe('0');
    expect(formatExactDecimal(3_600_000_000_000n, NS_PER.s)).toBe('3600');
  });
});

describe('detectUnit', () => {
  it.each([
    [1, 's'],
    [10, 's'],
    [11, 's'],
    [13, 'ms'],
    [16, 'us'],
    [19, 'ns'],
  ] as const)('%i digits → %s', (digits, unit) => {
    expect(detectUnit(digits)).toBe(unit);
  });
});

describe('parseTimestamp — Unix', () => {
  it('auto-detects seconds, milliseconds, microseconds and nanoseconds exactly', () => {
    expect(parsed(String(T)).instant).toBe(BigInt(T) * NS_PER.s);
    expect(parsed(String(T)).format).toEqual({
      kind: 'unix',
      unit: 's',
      auto: true,
      ambiguous: false,
      digits: 10,
    });
    expect(parsed(`${T}123`).instant).toBe((BigInt(T) * 1000n + 123n) * NS_PER.ms);
    expect(parsed(`${T}123456`).instant).toBe(BigInt(T) * NS_PER.s + 123_456_000n);
    expect(parsed(`${T}123456789`).instant).toBe(BigInt(T) * NS_PER.s + 123_456_789n);
    expect(parsed(`${T}123456789`).format).toMatchObject({ unit: 'ns', digits: 19 });
  });

  it('handles negative, fractional and digit-grouped values', () => {
    expect(toEpochMs(parsed('-86400').instant)).toBe(-86_400_000);
    expect(toEpochMs(parsed(`${T}.5`).instant)).toBe(T * 1000 + 500);
    expect(parsed('1_795_953_600').instant).toBe(BigInt(T) * NS_PER.s);
  });

  it('flags small numbers as ambiguous and honours a manual unit', () => {
    expect(parsed('0').format).toMatchObject({ unit: 's', ambiguous: true });
    expect(parsed('1000000').format).toMatchObject({ unit: 's', ambiguous: true });
    const asMs = parsed('1000000', 'ms');
    expect(asMs.format).toMatchObject({ unit: 'ms', auto: false, ambiguous: false });
    expect(toEpochMs(asMs.instant)).toBe(1_000_000);
  });

  it('rejects values outside the Date range', () => {
    expect(parseTimestamp('99999999999999999999999')).toMatchObject({ ok: false });
  });
});

describe('parseTimestamp — ISO 8601', () => {
  it('parses UTC with up to nanosecond fractions', () => {
    expect(parsed('2026-11-29T12:00:00Z').instant).toBe(BigInt(T) * NS_PER.s);
    expect(parsed('2026-11-29T12:00:00.123456789Z').instant).toBe(
      BigInt(T) * NS_PER.s + 123_456_789n,
    );
    expect(parsed('2026-11-29T12:00:00Z').format).toEqual({ kind: 'iso', zone: 'utc' });
  });

  it('applies explicit offsets', () => {
    expect(toEpochMs(parsed('2026-11-29T18:30:00+06:30').instant)).toBe(T * 1000);
    expect(toEpochMs(parsed('2026-11-29T07:00:00-0500').instant)).toBe(T * 1000);
    expect(toEpochMs(parsed('2026-11-29 12:00:00 +00').instant)).toBe(T * 1000);
  });

  it('treats date-only as UTC midnight and no-offset times as local', () => {
    expect(toEpochMs(parsed('2026-11-29').instant)).toBe(Date.UTC(2026, 10, 29));
    expect(parsed('2026-11-29').format).toEqual({ kind: 'iso', zone: 'date-only' });
    expect(toEpochMs(parsed('2026-11-29T12:00:00').instant)).toBe(localEpochMs(2026, 11, 29, 12));
  });

  it('keeps years 0–99 and extended years literal', () => {
    expect(new Date(toEpochMs(parsed('0050-01-01T00:00:00Z').instant)).getUTCFullYear()).toBe(50);
    expect(utcEpochMs(50, 1, 1)).toBe(Date.parse('0050-01-01T00:00:00Z'));
    expect(toEpochMs(parsed('+012345-01-01T00:00:00Z').instant)).toBe(
      Date.parse('+012345-01-01T00:00:00Z'),
    );
  });

  it('rejects impossible dates and times', () => {
    expect(parseTimestamp('2026-02-30')).toEqual({ ok: false, error: '2026-02 has no day 30.' });
    expect(parseTimestamp('2026-13-01')).toMatchObject({ ok: false });
    expect(parseTimestamp('2026-11-29T24:00:00Z')).toMatchObject({ ok: false });
  });
});

describe('parseTimestamp — other strings', () => {
  it('recognises RFC 2822', () => {
    const result = parsed('Sun, 29 Nov 2026 12:00:00 +0000');
    expect(result.format).toEqual({ kind: 'rfc2822' });
    expect(toEpochMs(result.instant)).toBe(T * 1000);
  });

  it('falls back to the browser date parser', () => {
    const result = parsed('Nov 29 2026 12:00:00 GMT');
    expect(result.format).toEqual({ kind: 'date-string' });
    expect(toEpochMs(result.instant)).toBe(T * 1000);
  });

  it('reports empty input without a message and garbage with one', () => {
    expect(parseTimestamp('  ')).toEqual({ ok: false, error: '' });
    const garbage = parseTimestamp('next tuesday-ish');
    expect(garbage.ok).toBe(false);
    expect(!garbage.ok && garbage.error).toMatch(/Not a Unix timestamp/);
  });
});

describe('describeFormat', () => {
  it('describes what was detected', () => {
    expect(describeFormat(parsed(String(T)).format)).toBe(
      'Unix seconds (auto-detected · 10 digits)',
    );
    expect(describeFormat(parsed('5', 'ms').format)).toBe('Unix milliseconds');
    expect(describeFormat(parsed('2026-11-29T12:00:00').format)).toMatch(/local time/);
  });
});

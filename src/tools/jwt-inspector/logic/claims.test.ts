import { describe, expect, it } from 'vitest';

import { evaluateValidity, formatNumericDate, formatRelative, summarizeClaims } from './claims';

const NOW = Date.UTC(2026, 10, 29, 12, 0, 0); // 2026-11-29T12:00:00Z
const NOW_S = NOW / 1000;
const UTC_EN = { locale: 'en-US', timeZone: 'UTC' };

describe('evaluateValidity', () => {
  it('is valid inside [nbf, exp)', () => {
    expect(evaluateValidity({ nbf: NOW_S - 10, exp: NOW_S + 10 }, NOW)).toEqual({
      status: 'valid',
      hasExpiry: true,
    });
  });

  it('is expired at and after exp', () => {
    expect(evaluateValidity({ exp: NOW_S }, NOW).status).toBe('expired');
    expect(evaluateValidity({ exp: NOW_S - 1 }, NOW).status).toBe('expired');
    expect(evaluateValidity({ exp: NOW_S + 1 }, NOW).status).toBe('valid');
  });

  it('is not yet valid before nbf', () => {
    expect(evaluateValidity({ nbf: NOW_S + 60 }, NOW).status).toBe('not-yet-valid');
    expect(evaluateValidity({ nbf: NOW_S }, NOW).status).toBe('valid');
  });

  it('reports tokens without exp as valid but non-expiring, ignoring bad types', () => {
    expect(evaluateValidity({}, NOW)).toEqual({ status: 'valid', hasExpiry: false });
    expect(evaluateValidity({ exp: '2026-01-01' }, NOW)).toEqual({
      status: 'valid',
      hasExpiry: false,
    });
  });
});

describe('formatting', () => {
  it('formats NumericDates in local time, UTC and relative terms', () => {
    const time = formatNumericDate(NOW_S + 3600, NOW, UTC_EN);
    expect(time.utc).toBe('2026-11-29T13:00:00Z');
    expect(time.local).toMatch(/Nov 29, 2026.*1:00:00\s?PM UTC/);
    expect(time.relative).toBe('in 1 hour');
  });

  it('keeps sub-second precision in UTC output', () => {
    expect(formatNumericDate(NOW_S + 0.5, NOW, UTC_EN).utc).toBe('2026-11-29T12:00:00.500Z');
  });

  it('chooses the largest whole relative unit', () => {
    expect(formatRelative(NOW - 2 * 86_400_000, NOW, 'en-US')).toBe('2 days ago');
    expect(formatRelative(NOW + 90_000, NOW, 'en-US')).toBe('in 1 minute');
    expect(formatRelative(NOW, NOW, 'en-US')).toBe('now');
  });
});

describe('summarizeClaims', () => {
  it('lists present registered claims in RFC order with times', () => {
    const rows = summarizeClaims(
      { exp: NOW_S + 60, sub: 'user', iss: 'issuer', custom: 1, aud: ['a', 'b'] },
      NOW,
      UTC_EN,
    );
    expect(rows.map((row) => row.claim)).toEqual(['iss', 'sub', 'aud', 'exp']);
    expect(rows.find((row) => row.claim === 'aud')?.value).toBe('a, b');
    expect(rows.find((row) => row.claim === 'exp')?.time?.relative).toBe('in 1 minute');
  });

  it('flags claims with the wrong type', () => {
    const rows = summarizeClaims({ iss: 42, exp: 'soon', aud: [1] }, NOW, UTC_EN);
    expect(rows.find((row) => row.claim === 'iss')?.problem).toMatch(/string/);
    expect(rows.find((row) => row.claim === 'exp')?.problem).toMatch(/NumericDate/);
    expect(rows.find((row) => row.claim === 'exp')?.time).toBeUndefined();
    expect(rows.find((row) => row.claim === 'aud')?.problem).toMatch(/array of strings/);
  });

  it('flags out-of-range dates instead of throwing', () => {
    const [row] = summarizeClaims({ exp: 1e300 }, NOW, UTC_EN);
    expect(row?.problem).toMatch(/NumericDate/);
  });
});

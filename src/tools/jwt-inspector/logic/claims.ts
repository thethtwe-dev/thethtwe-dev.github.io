import type { JsonObject } from './decode';

export const REGISTERED_CLAIMS = ['iss', 'sub', 'aud', 'exp', 'nbf', 'iat', 'jti'] as const;
export type RegisteredClaim = (typeof REGISTERED_CLAIMS)[number];

export const CLAIM_LABELS: Readonly<Record<RegisteredClaim, string>> = {
  iss: 'Issuer',
  sub: 'Subject',
  aud: 'Audience',
  exp: 'Expires',
  nbf: 'Not before',
  iat: 'Issued at',
  jti: 'JWT ID',
};

const TIME_CLAIMS: ReadonlySet<RegisteredClaim> = new Set(['exp', 'nbf', 'iat']);
/** `Date` supports ±8.64e15 ms. */
const MAX_DATE_MS = 8.64e15;

export interface ClaimTime {
  /** e.g. "Nov 29, 2026, 7:00:00 PM GMT+7" (viewer's locale and time zone). */
  local: string;
  /** e.g. "2026-11-29T12:00:00Z". */
  utc: string;
  /** e.g. "in 59 minutes" / "2 days ago". */
  relative: string;
}

export interface ClaimSummary {
  claim: RegisteredClaim;
  label: string;
  /** Display string for the raw value. */
  value: string;
  time?: ClaimTime;
  /** Set when the value has the wrong type for its claim. */
  problem?: string;
}

export interface FormatOptions {
  locale?: string;
  timeZone?: string;
}

export type ValidityStatus = 'valid' | 'expired' | 'not-yet-valid';

export interface Validity {
  status: ValidityStatus;
  /** Whether the token has a usable `exp` claim. */
  hasExpiry: boolean;
}

function isNumericDate(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isFinite(value) && Math.abs(value * 1000) <= MAX_DATE_MS
  );
}

const RELATIVE_UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

/** "in 3 hours" / "5 minutes ago", using the largest whole unit. */
export function formatRelative(targetMs: number, nowMs: number, locale?: string): string {
  const deltaSeconds = (targetMs - nowMs) / 1000;
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  for (const [unit, seconds] of RELATIVE_UNITS) {
    if (Math.abs(deltaSeconds) >= seconds || unit === 'second') {
      return format.format(Math.trunc(deltaSeconds / seconds), unit);
    }
  }
  return format.format(0, 'second');
}

export function formatNumericDate(
  epochSeconds: number,
  nowMs: number,
  options: FormatOptions = {},
): ClaimTime {
  const ms = epochSeconds * 1000;
  const local = new Intl.DateTimeFormat(options.locale, {
    dateStyle: 'medium',
    timeStyle: 'long',
    timeZone: options.timeZone,
  }).format(ms);
  const utc = new Date(ms).toISOString().replace('.000Z', 'Z');
  return { local, utc, relative: formatRelative(ms, nowMs, options.locale) };
}

function describeValue(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

/** Registered claims present in the payload, in RFC 7519 order. */
export function summarizeClaims(
  payload: JsonObject,
  nowMs: number,
  options: FormatOptions = {},
): ClaimSummary[] {
  const rows: ClaimSummary[] = [];
  for (const claim of REGISTERED_CLAIMS) {
    if (!Object.hasOwn(payload, claim)) continue;
    const raw = payload[claim];
    const row: ClaimSummary = { claim, label: CLAIM_LABELS[claim], value: describeValue(raw) };

    if (TIME_CLAIMS.has(claim)) {
      if (isNumericDate(raw)) row.time = formatNumericDate(raw, nowMs, options);
      else row.problem = 'Should be a NumericDate (seconds since the Unix epoch).';
    } else if (claim === 'aud') {
      if (Array.isArray(raw) && raw.every((item) => typeof item === 'string')) {
        row.value = raw.join(', ');
      } else if (typeof raw !== 'string') {
        row.problem = 'Should be a string or an array of strings.';
      }
    } else if (typeof raw !== 'string') {
      row.problem = 'Should be a string.';
    }
    rows.push(row);
  }
  return rows;
}

/**
 * Time-based validity per RFC 7519 §4.1.4–4.1.5 (no clock-skew leeway): expired when
 * now ≥ exp, not yet valid when now < nbf. Non-numeric values are ignored.
 */
export function evaluateValidity(payload: JsonObject, nowMs: number): Validity {
  const { exp, nbf } = payload;
  const hasExpiry = isNumericDate(exp);
  if (hasExpiry && nowMs >= exp * 1000) return { status: 'expired', hasExpiry };
  if (isNumericDate(nbf) && nowMs < nbf * 1000) return { status: 'not-yet-valid', hasExpiry };
  return { status: 'valid', hasExpiry };
}

const RELATIVE_UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

/** "in 3 hours" / "5 minutes ago" / "now", using the largest whole unit. */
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

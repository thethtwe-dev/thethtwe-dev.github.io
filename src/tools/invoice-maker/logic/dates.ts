const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Local calendar date as `YYYY-MM-DD` (the value format of `<input type="date">`). */
export function toIsoDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parse `YYYY-MM-DD` as a UTC midnight timestamp, or null if it isn't a real date. */
function parseIso(iso: string): number | null {
  const match = ISO_DATE.exec(iso);
  if (!match) return null;
  const [, y = '', m = '', d = ''] = match;
  const time = Date.UTC(Number(y), Number(m) - 1, Number(d));
  const check = new Date(time);
  // Date.UTC treats years 0–99 as 1900–1999; reject them and impossible dates like 02-30.
  if (
    Number(y) < 1000 ||
    check.getUTCMonth() !== Number(m) - 1 ||
    check.getUTCDate() !== Number(d)
  ) {
    return null;
  }
  return time;
}

export function isIsoDate(value: string): boolean {
  return parseIso(value) !== null;
}

export function addDays(iso: string, days: number): string {
  const time = parseIso(iso);
  if (time === null) return iso;
  return new Date(time + days * 86_400_000).toISOString().slice(0, 10);
}

const displayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** `2026-11-29` → "29 Nov 2026" (no time-zone shift); invalid or empty → "". */
export function formatDisplayDate(iso: string): string {
  const time = parseIso(iso);
  return time === null ? '' : displayFormat.format(time);
}

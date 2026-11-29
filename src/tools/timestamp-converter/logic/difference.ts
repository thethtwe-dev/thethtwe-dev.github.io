import { formatExactDecimal, type Instant, NS_PER } from './instant';

export interface Difference {
  /** B − A in nanoseconds. */
  deltaNs: bigint;
  /** Exact, signed. */
  totalSeconds: string;
  totalMilliseconds: string;
  /** Magnitude breakdown. */
  days: bigint;
  hours: bigint;
  minutes: bigint;
  seconds: bigint;
  milliseconds: bigint;
  /** e.g. `1d 2h 3m 4s` (`250ms` appended when present). */
  human: string;
  /** −1 when B is before A, 0 when equal, 1 when after. */
  direction: -1 | 0 | 1;
}

const NS_PER_MINUTE = 60n * NS_PER.s;
const NS_PER_HOUR = 60n * NS_PER_MINUTE;
const NS_PER_DAY = 24n * NS_PER_HOUR;

/** Exact difference B − A with a d/h/m/s breakdown of its magnitude. */
export function difference(a: Instant, b: Instant): Difference {
  const deltaNs = b - a;
  let rest = deltaNs < 0n ? -deltaNs : deltaNs;
  const days = rest / NS_PER_DAY;
  rest %= NS_PER_DAY;
  const hours = rest / NS_PER_HOUR;
  rest %= NS_PER_HOUR;
  const minutes = rest / NS_PER_MINUTE;
  rest %= NS_PER_MINUTE;
  const seconds = rest / NS_PER.s;
  rest %= NS_PER.s;
  const milliseconds = rest / NS_PER.ms;

  const units: [bigint, string][] = [
    [days, 'd'],
    [hours, 'h'],
    [minutes, 'm'],
    [seconds, 's'],
  ];
  const first = units.findIndex(([value]) => value !== 0n);
  const parts = first === -1 ? [] : units.slice(first).map(([value, unit]) => `${value}${unit}`);
  if (milliseconds !== 0n) parts.push(`${milliseconds}ms`);

  return {
    deltaNs,
    totalSeconds: formatExactDecimal(deltaNs, NS_PER.s),
    totalMilliseconds: formatExactDecimal(deltaNs, NS_PER.ms),
    days,
    hours,
    minutes,
    seconds,
    milliseconds,
    human: parts.length > 0 ? parts.join(' ') : '0s',
    direction: deltaNs === 0n ? 0 : deltaNs > 0n ? 1 : -1,
  };
}

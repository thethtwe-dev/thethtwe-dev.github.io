import { clamp, from8Bit, hslToRgb, oklchToGamutRgb, type Rgba } from './convert';

/**
 * Parse a colour written as hex (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `#` optional),
 * `rgb()`/`rgba()`, `hsl()`/`hsla()` (comma or space syntax, `/ alpha`), `oklch()`, or Flutter
 * (`Color(0xAARRGGBB)`, `0xAARRGGBB`, `Color.fromARGB(a, r, g, b)`, `Color.fromRGBO(r, g, b, o)`).
 * Out-of-range values are clamped; OKLCH outside sRGB is gamut-mapped. Returns null otherwise.
 */
export function parseColor(input: string): Rgba | null {
  const text = input.trim().toLowerCase().replace(/;$/, '');
  if (text === '') return null;
  return parseHex(text) ?? parseFunction(text) ?? parseFlutter(text);
}

function parseHex(text: string): Rgba | null {
  const match = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text);
  const hex = match?.[1];
  if (hex === undefined) return null;
  const full = hex.length <= 4 ? hex.replace(/./g, '$&$&') : hex;
  const channel = (index: number) => Number.parseInt(full.slice(index, index + 2), 16);
  return {
    ...from8Bit(channel(0), channel(2), channel(4)),
    a: full.length === 8 ? channel(6) / 255 : 1,
  };
}

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/;

interface Token {
  value: number;
  unit: string;
}

/** `12.5%` → { value: 12.5, unit: '%' }; `90deg` → { 90, 'deg' }. */
function token(text: string): Token | null {
  const match = NUMBER.exec(text);
  if (!match) return null;
  const unit = text.slice(match[0].length);
  if (!/^(?:%|deg|grad|rad|turn)?$/.test(unit)) return null;
  return { value: Number(match[0]), unit };
}

/** Split function arguments in either `a, b, c, d` or `a b c / d` syntax. */
function splitArguments(body: string): { channels: string[]; alpha: string | null } | null {
  const [main = '', alpha, extra] = body.split('/').map((part) => part.trim());
  if (extra !== undefined) return null;
  const parts = main.includes(',') ? main.split(',').map((part) => part.trim()) : main.split(/\s+/);
  if (alpha !== undefined) return parts.length === 3 ? { channels: parts, alpha } : null;
  if (parts.length === 4 && main.includes(','))
    return { channels: parts.slice(0, 3), alpha: parts[3] ?? null };
  return parts.length === 3 ? { channels: parts, alpha: null } : null;
}

function parseAlpha(text: string | null): number | null {
  if (text === null) return 1;
  const t = token(text);
  if (!t || (t.unit !== '' && t.unit !== '%')) return null;
  return clamp(t.unit === '%' ? t.value / 100 : t.value);
}

function hueDegrees(t: Token): number | null {
  switch (t.unit) {
    case '':
    case 'deg':
      return t.value;
    case 'grad':
      return (t.value * 360) / 400;
    case 'rad':
      return (t.value * 180) / Math.PI;
    case 'turn':
      return t.value * 360;
    default:
      return null;
  }
}

function parseFunction(text: string): Rgba | null {
  const match = /^(rgba?|hsla?|oklch)\((.*)\)$/.exec(text);
  if (!match) return null;
  const [, name = '', body = ''] = match;
  const args = splitArguments(body);
  if (!args) return null;
  const tokens = args.channels.map(token);
  const a = parseAlpha(args.alpha);
  if (tokens.some((t) => t === null) || a === null) return null;
  const [t1, t2, t3] = tokens as [Token, Token, Token];

  if (name.startsWith('rgb')) {
    const channel = (t: Token) =>
      t.unit === '%' ? t.value / 100 : t.unit === '' ? t.value / 255 : Number.NaN;
    const [r, g, b] = [channel(t1), channel(t2), channel(t3)];
    if ([r, g, b].some(Number.isNaN)) return null;
    return { r: clamp(r), g: clamp(g), b: clamp(b), a };
  }
  if (name.startsWith('hsl')) {
    const h = hueDegrees(t1);
    if (h === null || t2.unit === 'deg' || t3.unit === 'deg') return null;
    return { ...hslToRgb({ h, s: clamp(t2.value / 100), l: clamp(t3.value / 100) }), a };
  }
  // oklch(L C H): L is 0–1 or a percentage; C is a number or a percentage of 0.4.
  const l = t1.unit === '%' ? t1.value / 100 : t1.value;
  const c = t2.unit === '%' ? (t2.value / 100) * 0.4 : t2.value;
  const h = hueDegrees(t3);
  if (h === null || (t1.unit !== '' && t1.unit !== '%') || (t2.unit !== '' && t2.unit !== '%')) {
    return null;
  }
  return { ...oklchToGamutRgb({ l: clamp(l), c: Math.max(0, c), h }), a };
}

function parseFlutter(text: string): Rgba | null {
  const hex = /^(?:const\s+)?(?:color\(\s*)?0x([0-9a-f]{8})\s*\)?$/.exec(text);
  if (hex?.[1]) {
    const value = hex[1];
    const byte = (index: number) => Number.parseInt(value.slice(index, index + 2), 16);
    return { ...from8Bit(byte(2), byte(4), byte(6)), a: byte(0) / 255 };
  }
  const argb = /^(?:const\s+)?color\.from(argb|rgbo)\(([^)]*)\)$/.exec(text);
  if (!argb) return null;
  const numbers = (argb[2] ?? '').split(',').map((part) => Number(part.trim()));
  if (numbers.length !== 4 || numbers.some((n) => !Number.isFinite(n))) return null;
  const [p, q, r, s] = numbers as [number, number, number, number];
  const byte = (n: number) => clamp(Math.round(n), 0, 255);
  return argb[1] === 'argb'
    ? { ...from8Bit(byte(q), byte(r), byte(s)), a: byte(p) / 255 }
    : { ...from8Bit(byte(p), byte(q), byte(r)), a: clamp(s) };
}

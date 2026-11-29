import { rgbToHsl, rgbToOklch, to8Bit, type Rgba } from './convert';

const hex2 = (n: number) => n.toString(16).padStart(2, '0');

/** Round and drop trailing zeros: (0.1490, 3) → "0.149". */
export function trimNumber(value: number, digits: number): string {
  const fixed = value.toFixed(digits);
  return fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
}

const alphaByte = (a: number) => Math.round(a * 255);
const hasAlpha = (color: Rgba) => alphaByte(color.a) < 255;
const percent = (a: number) => `${trimNumber(a * 100, 1)}%`;

/** `#10b981`, or `#10b981cc` when translucent. */
export function toHex(color: Rgba): string {
  const { r, g, b } = to8Bit(color);
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${hasAlpha(color) ? hex2(alphaByte(color.a)) : ''}`;
}

/** Always 6-digit `#rrggbb` (for `<input type="color">` and SVG fills). */
export function toHex6(color: Rgba): string {
  return toHex({ ...color, a: 1 });
}

/** `rgb(16 185 129)` / `rgb(16 185 129 / 80%)` (CSS Color 4 space syntax). */
export function toRgbString(color: Rgba): string {
  const { r, g, b } = to8Bit(color);
  return `rgb(${String(r)} ${String(g)} ${String(b)}${hasAlpha(color) ? ` / ${percent(color.a)}` : ''})`;
}

/**
 * `hsl(160.1 83.9% 39.4%)`: one decimal, so pasting it back gives the identical 8-bit colour
 * (whole numbers can be a couple of units off).
 */
export function toHslString(color: Rgba, fallbackHue = 0): string {
  const { h, s, l } = rgbToHsl(color, fallbackHue);
  const hue = Number(trimNumber(h, 1)) % 360;
  const body = `${trimNumber(hue, 1)} ${trimNumber(s * 100, 1)}% ${trimNumber(l * 100, 1)}%`;
  return `hsl(${body}${hasAlpha(color) ? ` / ${percent(color.a)}` : ''})`;
}

/**
 * `oklch(0.69587 0.14905 162.47)`: lightness and chroma to 5 places, hue to 2 — the least
 * precision with which every 8-bit sRGB colour pastes back exactly (4 places is off by one
 * step for ~0.07% of colours, mostly vivid ones with a channel near 0).
 */
export function toOklchString(color: Rgba): string {
  const { l, c, h } = rgbToOklch(color);
  const body = `${trimNumber(l, 5)} ${trimNumber(c, 5)} ${trimNumber(h, 2)}`;
  return `oklch(${body}${hasAlpha(color) ? ` / ${percent(color.a)}` : ''})`;
}

/** Flutter's `Color(0xAARRGGBB)`. */
export function toFlutter(color: Rgba): string {
  const { r, g, b } = to8Bit(color);
  return `Color(0x${[alphaByte(color.a), r, g, b].map(hex2).join('').toUpperCase()})`;
}

/** Lower-case kebab-case token name: "Brand Blue!" → "brand-blue". */
export function tokenName(input: string, fallback = 'brand'): string {
  const name = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return name === '' ? fallback : name;
}

export function toCssVariable(color: Rgba, name: string): string {
  return `--color-${tokenName(name)}: ${toHex(color)};`;
}

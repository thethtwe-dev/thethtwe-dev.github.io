import { hslToRgb, type Rgba, rgbToHsl } from './convert';
import { toHex } from './format';
import { parseColor } from './parse';

/**
 * The active colour, kept as HSLA so the hue survives when saturation is dragged to 0, plus the
 * text the user is typing (which may be temporarily invalid).
 */
export interface ColorState {
  h: number;
  s: number;
  l: number;
  a: number;
  text: string;
}

export function toRgba({ h, s, l, a }: ColorState): Rgba {
  return { ...hslToRgb({ h, s, l }), a };
}

/** State for a colour set by a control (picker, slider, preset…): the text becomes its hex. */
export function fromRgba(color: Rgba, previousHue = 0): ColorState {
  const hsl = rgbToHsl(color, previousHue);
  return { ...hsl, a: color.a, text: toHex(color) };
}

/** Typing: keep exactly what was typed; adopt the colour only when it parses. */
export function withText(state: ColorState, text: string): ColorState {
  const parsed = parseColor(text);
  return parsed ? { ...rgbToHsl(parsed, state.h), a: parsed.a, text } : { ...state, text };
}

export function initialColor(hex: string): ColorState {
  const parsed = parseColor(hex);
  return parsed ? fromRgba(parsed) : { h: 0, s: 0, l: 0, a: 1, text: hex };
}

/** A random opaque colour from the Web Crypto API (never Math.random). */
export function randomColor(): Rgba {
  const [r = 0, g = 0, b = 0] = crypto.getRandomValues(new Uint8Array(3));
  return { r: r / 255, g: g / 255, b: b / 255, a: 1 };
}

export const PRESETS: readonly { name: string; hex: string }[] = [
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Violet', hex: '#8b5cf6' },
  { name: 'Pink', hex: '#ec4899' },
  { name: 'Red', hex: '#ef4444' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Slate', hex: '#64748b' },
  { name: 'Myanmar flag yellow', hex: '#fecb00' },
  { name: 'Myanmar flag green', hex: '#34b233' },
  { name: 'Myanmar flag red', hex: '#ea2839' },
];

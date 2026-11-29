/** Colour parsing and WCAG 2.x contrast, used to warn about hard-to-scan colour choices. */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Parse `#rgb` / `#rrggbb` (the `#` is optional). Returns null for anything else. */
export function parseHexColor(input: string): Rgb | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  const hex = match?.[1];
  if (hex === undefined) return null;
  const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

/** Canonical lowercase `#rrggbb`, or null if invalid. */
export function normalizeHexColor(input: string): string | null {
  const rgb = parseHexColor(input);
  if (!rgb) return null;
  return `#${[rgb.r, rgb.g, rgb.b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function linearize(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance (0 = black, 1 = white). */
export function relativeLuminance({ r, g, b }: Rgb): number {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/** WCAG contrast ratio, 1–21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (lighter + 0.05) / (darker + 0.05);
}

/** Below this, many phone cameras struggle to read the code reliably. */
export const MIN_SCAN_CONTRAST = 4.5;

export type ScanRisk = 'ok' | 'low-contrast' | 'inverted';

/**
 * `low-contrast` when the ratio is under MIN_SCAN_CONTRAST; otherwise `inverted` when the
 * modules are lighter than the background (light-on-dark), which some scanners can't read.
 */
export function assessColors(foreground: Rgb, background: Rgb): { ratio: number; risk: ScanRisk } {
  const ratio = contrastRatio(foreground, background);
  if (ratio < MIN_SCAN_CONTRAST) return { ratio, risk: 'low-contrast' };
  if (relativeLuminance(foreground) > relativeLuminance(background))
    return { ratio, risk: 'inverted' };
  return { ratio, risk: 'ok' };
}

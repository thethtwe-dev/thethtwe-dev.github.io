import { contrastRatio } from '@/utils/color';

import { clamp, oklchToGamutRgb, type Rgb, type Rgba, rgbToOklch, to8Bit } from './convert';

export interface WcagLevel {
  id: 'aa' | 'aa-large' | 'aaa' | 'aaa-large';
  label: string;
  detail: string;
  minimum: number;
}

export const WCAG_LEVELS: readonly WcagLevel[] = [
  { id: 'aa', label: 'AA Normal', detail: 'Body text', minimum: 4.5 },
  {
    id: 'aa-large',
    label: 'AA Large / UI',
    detail: '24px, 18.66px bold, icons and borders',
    minimum: 3,
  },
  { id: 'aaa', label: 'AAA Normal', detail: 'Enhanced body text', minimum: 7 },
  { id: 'aaa-large', label: 'AAA Large', detail: 'Enhanced large text', minimum: 4.5 },
];

/** Blend a (possibly translucent) colour over an opaque one. */
export function composite(top: Rgba, bottom: Rgb): Rgb {
  return {
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
  };
}

/**
 * WCAG 2.x contrast of a foreground over a background, on the 8-bit colours actually shown.
 * A translucent background is first placed on white; the foreground on that.
 */
export function wcagContrast(foreground: Rgba, background: Rgba): number {
  const bg = composite(background, { r: 1, g: 1, b: 1 });
  return contrastRatio(to8Bit(composite(foreground, bg)), to8Bit(bg));
}

/**
 * The ratio as shown: truncated (not rounded) to 2 decimals, so 4.497 shows "4.49" and never
 * looks like a pass.
 */
export function formatRatio(ratio: number): string {
  return `${(Math.floor(ratio * 100) / 100).toFixed(2)} : 1`;
}

export function passes(ratio: number, level: WcagLevel): boolean {
  return ratio >= level.minimum;
}

/**
 * The foreground closest to `foreground` (in OKLCH lightness, keeping hue and as much chroma as
 * sRGB allows) that reaches `target` contrast on `background`. Searches both lighter and darker
 * and returns the smaller change, or null if neither direction can reach the target.
 */
export function nearestPassingForeground(
  foreground: Rgba,
  background: Rgba,
  target = 4.5,
): { color: Rgba; ratio: number } | null {
  const { l, c, h } = rgbToOklch(foreground);
  const at = (lightness: number): Rgba => ({
    ...oklchToGamutRgb({ l: clamp(lightness), c, h }),
    a: 1,
  });
  const ratioAt = (lightness: number) => wcagContrast(at(lightness), background);

  let best: { color: Rgba; ratio: number; change: number } | null = null;
  for (const end of [0, 1]) {
    if (ratioAt(end) < target) continue;
    let failing = l;
    let passing = end;
    for (let i = 0; i < 32; i += 1) {
      const mid = (failing + passing) / 2;
      if (ratioAt(mid) >= target) passing = mid;
      else failing = mid;
    }
    const change = Math.abs(passing - l);
    if (!best || change < best.change)
      best = { color: at(passing), ratio: ratioAt(passing), change };
  }
  return best ? { color: best.color, ratio: best.ratio } : null;
}

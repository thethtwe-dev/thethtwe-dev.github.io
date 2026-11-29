import { oklchToGamutRgb, type Rgb, rgbToOklch } from './convert';
import { toHex, toOklchString, tokenName } from './format';

export const SHADE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type ShadeStep = (typeof SHADE_STEPS)[number];

/** Target OKLCH lightness per step — an evenly perceived ladder similar to Tailwind's. */
const LIGHTNESS = [0.975, 0.94, 0.89, 0.825, 0.74, 0.66, 0.575, 0.495, 0.43, 0.375, 0.27];
/** Share of the base chroma per step: soft tints, saturated mid-tones, calmer darks. */
const CHROMA = [0.14, 0.28, 0.5, 0.74, 0.92, 1, 0.96, 0.86, 0.74, 0.62, 0.46];

export interface Swatch {
  label: string;
  rgb: Rgb;
  hex: string;
  oklch: string;
  /** The input colour itself (placed at the step nearest its lightness). */
  isBase?: boolean;
}

function swatch(label: string, rgb: Rgb, isBase = false): Swatch {
  const color = { ...rgb, a: 1 };
  return { label, rgb, hex: toHex(color), oklch: toOklchString(color), isBase };
}

/**
 * An 11-step scale (50–950) in OKLCH: fixed perceptual lightness, chroma scaled from the base
 * colour, hue kept, and every step chroma-reduced into the sRGB gamut. The base colour replaces
 * the step whose lightness is closest to it, so it always appears in the scale.
 */
export function shadeScale(base: Rgb): Swatch[] {
  const { l, c, h } = rgbToOklch(base);
  let baseIndex = 0;
  LIGHTNESS.forEach((target, index) => {
    if (Math.abs(target - l) < Math.abs((LIGHTNESS[baseIndex] ?? 0) - l)) baseIndex = index;
  });
  return SHADE_STEPS.map((step, index) =>
    index === baseIndex
      ? swatch(String(step), base, true)
      : swatch(
          String(step),
          oklchToGamutRgb({ l: LIGHTNESS[index] ?? l, c: c * (CHROMA[index] ?? 1), h }),
        ),
  );
}

export type Harmony = 'complementary' | 'analogous' | 'triadic' | 'split' | 'tetradic';

export const HARMONIES: Readonly<Record<Harmony, { label: string; offsets: readonly number[] }>> = {
  complementary: { label: 'Complementary', offsets: [180] },
  analogous: { label: 'Analogous', offsets: [-30, 30] },
  triadic: { label: 'Triadic', offsets: [120, 240] },
  split: { label: 'Split-complementary', offsets: [150, 210] },
  tetradic: { label: 'Tetradic', offsets: [90, 180, 270] },
};

/**
 * Harmony colours: the base plus hue rotations in OKLCH, keeping lightness and chroma (reduced
 * into sRGB where a rotated hue can't be that colourful), so the set looks evenly balanced.
 */
export function harmony(base: Rgb, kind: Harmony): Swatch[] {
  const { l, c, h } = rgbToOklch(base);
  return [
    swatch('Base', base, true),
    ...HARMONIES[kind].offsets.map((offset) =>
      swatch(
        `${offset > 0 ? '+' : ''}${String(offset)}°`,
        oklchToGamutRgb({ l, c, h: h + offset }),
      ),
    ),
  ];
}

export function shadesAsCssVariables(shades: readonly Swatch[], name: string): string {
  const prefix = tokenName(name);
  return `:root {\n${shades.map((s) => `  --color-${prefix}-${s.label}: ${s.hex};`).join('\n')}\n}\n`;
}

export function shadesAsTailwindTheme(shades: readonly Swatch[], name: string): string {
  const prefix = tokenName(name);
  return `@theme {\n${shades.map((s) => `  --color-${prefix}-${s.label}: ${s.oklch};`).join('\n')}\n}\n`;
}

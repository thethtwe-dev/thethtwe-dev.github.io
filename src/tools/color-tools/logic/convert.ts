/**
 * Colour-space conversions in plain TypeScript.
 * - sRGB channels are 0–1 floats (gamma-encoded); alpha is 0–1.
 * - OKLab / OKLCH (Björn Ottosson's space) use the CSS Color 4 matrices, matching browsers.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Rgba extends Rgb {
  a: number;
}

/** Hue 0–360, saturation and lightness 0–1. */
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export interface Oklab {
  l: number;
  a: number;
  b: number;
}

/** Lightness 0–1, chroma ≥ 0, hue 0–360. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const normalizeHue = (hue: number) => ((hue % 360) + 360) % 360;

/* ---------------------------------------------------------------------------- HSL */

export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const k = (n: number) => (n + normalizeHue(h) / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return { r: f(0), g: f(8), b: f(4) };
}

/** RGB → HSL. Grey has no hue: `fallbackHue` keeps a slider's hue when saturation is 0. */
export function rgbToHsl({ r, g, b }: Rgb, fallbackHue = 0): Hsl {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d < 1e-9) return { h: fallbackHue, s: 0, l };
  const s = l === 0 || l === 1 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: normalizeHue(h * 60), s: clamp(s), l };
}

/* ---------------------------------------------------------------------------- OKLab */

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

type Matrix = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
];
type Vector = readonly [number, number, number];

const multiply = (m: Matrix, [x, y, z]: Vector): Vector => [
  m[0][0] * x + m[0][1] * y + m[0][2] * z,
  m[1][0] * x + m[1][1] * y + m[1][2] * z,
  m[2][0] * x + m[2][1] * y + m[2][2] * z,
];

/*
 * Matrices from CSS Color 4 (§18 sample code), so values round-trip exactly with browsers:
 * linear sRGB ↔ XYZ (D65) as exact fractions, and XYZ ↔ LMS ↔ OKLab at full precision.
 */
const LINEAR_SRGB_TO_XYZ: Matrix = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
];
const XYZ_TO_LINEAR_SRGB: Matrix = [
  [12831 / 3959, -329 / 214, -1974 / 3959],
  [-851781 / 878810, 1648619 / 878810, 36519 / 878810],
  [705 / 12673, -2585 / 12673, 705 / 667],
];
const XYZ_TO_LMS: Matrix = [
  [0.819022437996703, 0.3619062600528904, -0.1288737815209879],
  [0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
  [0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
];
const LMS_TO_OKLAB: Matrix = [
  [0.210454268309314, 0.7936177747023054, -0.0040720430116193],
  [1.9779985324311684, -2.42859224204858, 0.450593709617411],
  [0.0259040424655478, 0.7827717124575296, -0.8086757549230774],
];
const LMS_TO_XYZ: Matrix = [
  [1.2268798758459243, -0.5578149944602171, 0.2813910456659647],
  [-0.0405757452148008, 1.112286803280317, -0.0717110580655164],
  [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816],
];
const OKLAB_TO_LMS: Matrix = [
  [1, 0.3963377773761749, 0.2158037573099136],
  [1, -0.1055613458156586, -0.0638541728258133],
  [1, -0.0894841775298119, -1.2914855480194092],
];

export function rgbToOklab({ r, g, b }: Rgb): Oklab {
  const xyz = multiply(LINEAR_SRGB_TO_XYZ, [toLinear(r), toLinear(g), toLinear(b)]);
  const lms = multiply(XYZ_TO_LMS, xyz).map(Math.cbrt) as unknown as Vector;
  const [l, a, bb] = multiply(LMS_TO_OKLAB, lms);
  return { l, a, b: bb };
}

/** OKLab → sRGB (may fall outside 0–1 when the colour is out of the sRGB gamut). */
export function oklabToRgb({ l, a, b }: Oklab): Rgb {
  const lms = multiply(OKLAB_TO_LMS, [l, a, b]).map((value) => value ** 3) as unknown as Vector;
  const [lr, lg, lb] = multiply(XYZ_TO_LINEAR_SRGB, multiply(LMS_TO_XYZ, lms));
  return { r: fromLinear(lr), g: fromLinear(lg), b: fromLinear(lb) };
}

/** Below this chroma a colour is treated as grey (its hue is meaningless). */
export const ACHROMATIC = 2e-4;

export function rgbToOklch(rgb: Rgb): Oklch {
  const { l, a, b } = rgbToOklab(rgb);
  const c = Math.hypot(a, b);
  return { l, c, h: c < ACHROMATIC ? 0 : normalizeHue((Math.atan2(b, a) * 180) / Math.PI) };
}

export function oklchToRgb({ l, c, h }: Oklch): Rgb {
  const radians = (h * Math.PI) / 180;
  return oklabToRgb({ l, a: c * Math.cos(radians), b: c * Math.sin(radians) });
}

const EPSILON = 1e-6;

export function inGamut({ r, g, b }: Rgb): boolean {
  return [r, g, b].every((channel) => channel >= -EPSILON && channel <= 1 + EPSILON);
}

const clip = ({ r, g, b }: Rgb): Rgb => ({ r: clamp(r), g: clamp(g), b: clamp(b) });

/** Euclidean distance in OKLab (ΔE_OK). */
function deltaEOK(x: Rgb, y: Rgb): number {
  const a = rgbToOklab(x);
  const b = rgbToOklab(y);
  return Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

/** Just-noticeable difference and search precision from CSS Color 4 §13.2. */
const JND = 0.02;
const MIN_CHROMA_STEP = 0.0001;

/**
 * OKLCH → in-gamut sRGB with the CSS Color 4 gamut-mapping algorithm: keep lightness and hue,
 * and reduce chroma only until simply clipping the colour is within a just-noticeable
 * difference — so nearly-in-gamut colours (e.g. rounded values) are clipped, not desaturated.
 */
export function oklchToGamutRgb(color: Oklch): Rgb {
  const l = clamp(color.l);
  if (l >= 1) return { r: 1, g: 1, b: 1 };
  if (l <= 0) return { r: 0, g: 0, b: 0 };
  const origin = oklchToRgb({ ...color, l });
  if (inGamut(origin)) return clip(origin);
  if (deltaEOK(clip(origin), origin) < JND) return clip(origin);

  let min = 0;
  let max = color.c;
  let minInGamut = true;
  let current = origin;
  while (max - min > MIN_CHROMA_STEP) {
    const chroma = (min + max) / 2;
    current = oklchToRgb({ l, c: chroma, h: color.h });
    if (minInGamut && inGamut(current)) {
      min = chroma;
      continue;
    }
    const error = deltaEOK(clip(current), current);
    if (error < JND) {
      if (JND - error < MIN_CHROMA_STEP) return clip(current);
      minInGamut = false;
      min = chroma;
    } else {
      max = chroma;
    }
  }
  return clip(current);
}

/* ---------------------------------------------------------------------------- 8-bit */

/** 0–255 integer channels, as used by hex codes and WCAG maths. */
export function to8Bit({ r, g, b }: Rgb): { r: number; g: number; b: number } {
  return {
    r: Math.round(clamp(r) * 255),
    g: Math.round(clamp(g) * 255),
    b: Math.round(clamp(b) * 255),
  };
}

export function from8Bit(r: number, g: number, b: number): Rgb {
  return { r: r / 255, g: g / 255, b: b / 255 };
}

import { describe, expect, it } from 'vitest';

import {
  formatRatio,
  nearestPassingForeground,
  passes,
  wcagContrast,
  WCAG_LEVELS,
} from './contrast';
import {
  from8Bit,
  hslToRgb,
  inGamut,
  oklchToRgb,
  type Rgba,
  rgbToHsl,
  rgbToOklch,
} from './convert';
import {
  toCssVariable,
  toFlutter,
  toHex,
  toHslString,
  toOklchString,
  toRgbString,
  tokenName,
} from './format';
import { harmony, shadeScale, shadesAsCssVariables, shadesAsTailwindTheme } from './palette';
import { parseColor } from './parse';

const EMERALD: Rgba = { ...from8Bit(0x10, 0xb9, 0x81), a: 1 };
const WHITE: Rgba = { r: 1, g: 1, b: 1, a: 1 };
const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };

function parsed(text: string): Rgba {
  const color = parseColor(text);
  if (!color) throw new Error(`could not parse ${text}`);
  return color;
}

describe('formatting #10b981', () => {
  it('formats every output', () => {
    expect(toHex(EMERALD)).toBe('#10b981');
    expect(toRgbString(EMERALD)).toBe('rgb(16 185 129)');
    expect(toHslString(EMERALD)).toBe('hsl(160.1 84.1% 39.4%)');
    expect(toOklchString(EMERALD)).toBe('oklch(0.69587 0.14907 162.48)');
    expect(toFlutter(EMERALD)).toBe('Color(0xFF10B981)');
    expect(toCssVariable(EMERALD, 'Brand')).toBe('--color-brand: #10b981;');
  });

  it('adds alpha only when translucent', () => {
    const translucent = { ...EMERALD, a: 0.8 };
    expect(toHex(translucent)).toBe('#10b981cc');
    expect(toRgbString(translucent)).toBe('rgb(16 185 129 / 80%)');
    expect(toHslString(translucent)).toBe('hsl(160.1 84.1% 39.4% / 80%)');
    expect(toOklchString(translucent)).toBe('oklch(0.69587 0.14907 162.48 / 80%)');
    expect(toFlutter(translucent)).toBe('Color(0xCC10B981)');
  });

  it('names tokens in kebab-case', () => {
    expect(tokenName(' Brand Blue! ')).toBe('brand-blue');
    expect(tokenName('***')).toBe('brand');
  });
});

describe('parseColor', () => {
  it('reads every supported syntax for the same colour', () => {
    for (const text of [
      '#10b981',
      '10B981',
      'rgb(16, 185, 129)',
      'rgb(16 185 129)',
      'rgba(16, 185, 129, 1)',
      'rgb(6.27% 72.55% 50.59%)',
      'Color(0xFF10B981)',
      '0xff10b981',
      'const Color(0xFF10B981);',
      'Color.fromARGB(255, 16, 185, 129)',
      'Color.fromRGBO(16, 185, 129, 1.0)',
    ]) {
      expect(toHex(parsed(text)), text).toBe('#10b981');
    }
    expect(toHex(parsed('oklch(0.69587 0.14907 162.48)'))).toBe('#10b981');
    expect(toHex(parsed('oklch(69.59% 37.275% 162.48deg)'))).toBe('#10b981');
    expect(toHex(parsed('hsl(160.1 84.1% 39.4%)'))).toBe('#10b981');
  });

  it('reads short hex, alpha and hue units', () => {
    expect(toHex(parsed('#0f8'))).toBe('#00ff88');
    expect(parsed('#10b981cc').a).toBeCloseTo(0.8, 2);
    expect(parsed('#0f88').a).toBeCloseTo(0x88 / 255, 5);
    expect(parsed('rgb(0 0 0 / 25%)').a).toBe(0.25);
    expect(parsed('hsla(120, 100%, 50%, 0.5)')).toMatchObject({ g: 1, a: 0.5 });
    expect(toHex(parsed('hsl(0.5turn 100% 50%)'))).toBe('#00ffff');
    expect(toHex(parsed('hsl(3.14159rad 100% 50%)'))).toBe('#00ffff');
    expect(parsed('Color(0x8010B981)').a).toBeCloseTo(0x80 / 255, 5);
  });

  it('clamps out-of-range channels and gamut-maps OKLCH', () => {
    expect(toHex(parsed('rgb(300 -5 128)'))).toBe('#ff0080');
    const vivid = parsed('oklch(0.7 0.4 150)'); // far outside sRGB
    expect(inGamut(vivid)).toBe(true);
  });

  it('rejects nonsense', () => {
    for (const bad of [
      '',
      'red',
      '#12',
      '#12345',
      'rgb(1, 2)',
      'rgb(1 2 3 4)',
      'hsl(10, 20deg, 30%)',
      'Color(0x123)',
      'oklch(1 2)',
    ]) {
      expect(parseColor(bad), bad).toBeNull();
    }
  });
});

describe('colour spaces', () => {
  it('matches CSS Color 4 OKLCH reference values', () => {
    const red = rgbToOklch(from8Bit(255, 0, 0));
    expect(red.l).toBeCloseTo(0.628, 3);
    expect(red.c).toBeCloseTo(0.2577, 3);
    expect(red.h).toBeCloseTo(29.23, 1);
    expect(rgbToOklch(from8Bit(255, 255, 255))).toMatchObject({
      c: expect.any(Number) as number,
      h: 0,
    });
    expect(rgbToOklch(from8Bit(255, 255, 255)).l).toBeCloseTo(1, 6);
  });

  it('round-trips sRGB through OKLCH and HSL', () => {
    for (const hex of [
      '#10b981',
      '#3b82f6',
      '#ff0000',
      '#000000',
      '#ffffff',
      '#7f7f7f',
      '#123456',
    ]) {
      const color = parsed(hex);
      expect(toHex({ ...oklchToRgb(rgbToOklch(color)), a: 1 })).toBe(hex);
      expect(toHex({ ...hslToRgb(rgbToHsl(color)), a: 1 })).toBe(hex);
    }
  });

  it('prints every format so it parses back to the identical 8-bit colour', () => {
    // Dense near 0, where sRGB's linear segment amplifies rounding.
    const steps = [0, 1, 2, 3, 4, 5, 8, 16, 32, 64, 128, 200, 250, 254, 255];
    for (const r of steps)
      for (const g of steps)
        for (const b of steps) {
          const color: Rgba = { ...from8Bit(r, g, b), a: 1 };
          const hex = toHex(color);
          expect(toHex(parsed(toOklchString(color))), hex).toBe(hex);
          expect(toHex(parsed(toRgbString(color))), hex).toBe(hex);
          expect(toHex(parsed(toFlutter(color))), hex).toBe(hex);
          expect(toHex(parsed(toHslString(color))), hex).toBe(hex);
        }
  });

  it('keeps a slider hue for greys', () => {
    expect(rgbToHsl(from8Bit(128, 128, 128), 210).h).toBe(210);
  });
});

describe('palette', () => {
  it('builds an 11-step, in-gamut scale from light to dark that includes the base', () => {
    const shades = shadeScale(EMERALD);
    expect(shades.map((s) => s.label)).toEqual([
      '50',
      '100',
      '200',
      '300',
      '400',
      '500',
      '600',
      '700',
      '800',
      '900',
      '950',
    ]);
    expect(shades.filter((s) => s.isBase).map((s) => s.hex)).toEqual(['#10b981']);
    const lightness = shades.map((s) => rgbToOklch(s.rgb).l);
    expect([...lightness].sort((a, b) => b - a)).toEqual(lightness);
    for (const s of shades) expect(inGamut(s.rgb)).toBe(true);
  });

  it('keeps a vivid blue in gamut at every step', () => {
    for (const s of shadeScale(parsed('#0000ff')))
      expect(inGamut(oklchToRgb(rgbToOklch(s.rgb)))).toBe(true);
  });

  it('rotates hue in OKLCH for harmonies', () => {
    const complementary = harmony(EMERALD, 'complementary');
    expect(complementary).toHaveLength(2);
    const [base, other] = complementary.map((s) => rgbToOklch(s.rgb));
    expect(Math.abs((other?.h ?? 0) - (base?.h ?? 0))).toBeCloseTo(180, 0);
    expect(harmony(EMERALD, 'triadic')).toHaveLength(3);
    expect(harmony(EMERALD, 'tetradic')).toHaveLength(4);
    expect(harmony(EMERALD, 'split').map((s) => s.label)).toEqual(['Base', '+150°', '+210°']);
    expect(harmony(EMERALD, 'analogous').map((s) => s.label)).toEqual(['Base', '-30°', '+30°']);
  });

  it('exports CSS variables and a Tailwind v4 @theme block', () => {
    const shades = shadeScale(EMERALD);
    const css = shadesAsCssVariables(shades, 'Brand');
    expect(css.split('\n')).toHaveLength(14);
    expect(css).toContain('--color-brand-500: #10b981;');
    expect(shadesAsTailwindTheme(shades, 'brand')).toMatch(
      /^@theme \{\n {2}--color-brand-50: oklch\(/,
    );
  });
});

describe('WCAG contrast', () => {
  it('computes reference ratios on 8-bit colours', () => {
    expect(wcagContrast(BLACK, WHITE)).toBeCloseTo(21, 5);
    expect(formatRatio(wcagContrast(parsed('#767676'), WHITE))).toBe('4.54 : 1');
    expect(formatRatio(wcagContrast(EMERALD, WHITE))).toBe('2.53 : 1'); // 2.538…, truncated
    expect(formatRatio(4.4999)).toBe('4.49 : 1'); // truncated, never rounded up to a pass
  });

  it('composites translucent colours before measuring', () => {
    const halfBlack = { ...BLACK, a: 0.5 };
    expect(wcagContrast(halfBlack, WHITE)).toBeCloseTo(wcagContrast(parsed('#808080'), WHITE), 1);
  });

  it('checks each level at its threshold', () => {
    const [aa, aaLarge, aaa, aaaLarge] = WCAG_LEVELS;
    if (!aa || !aaLarge || !aaa || !aaaLarge) throw new Error('levels');
    expect([
      passes(4.5, aa),
      passes(4.49, aa),
      passes(3, aaLarge),
      passes(6.99, aaa),
      passes(4.5, aaaLarge),
    ]).toEqual([true, false, true, false, true]);
  });

  it('finds the nearest passing foreground in OKLCH lightness', () => {
    const fix = nearestPassingForeground(EMERALD, WHITE);
    expect(fix).not.toBeNull();
    if (!fix) return;
    expect(fix.ratio).toBeGreaterThanOrEqual(4.5);
    expect(fix.ratio).toBeLessThan(4.7); // just past the threshold, not black
    expect(rgbToOklch(fix.color).l).toBeLessThan(rgbToOklch(EMERALD).l); // darker on white
    // Same hue, within the few degrees CSS gamut mapping (clip within a JND) may shift it.
    expect(Math.abs(rgbToOklch(fix.color).h - rgbToOklch(EMERALD).h)).toBeLessThan(5);

    const onBlack = nearestPassingForeground(parsed('#333333'), BLACK);
    expect(onBlack && rgbToOklch(onBlack.color).l).toBeGreaterThan(rgbToOklch(parsed('#333333')).l);
    expect(nearestPassingForeground(EMERALD, WHITE, 22)).toBeNull();
  });
});

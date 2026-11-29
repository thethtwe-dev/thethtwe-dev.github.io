import { describe, expect, it } from 'vitest';

import {
  assessColors,
  contrastRatio,
  normalizeHexColor,
  parseHexColor,
  relativeLuminance,
} from './contrast';

const BLACK = { r: 0, g: 0, b: 0 };
const WHITE = { r: 255, g: 255, b: 255 };

describe('hex colours', () => {
  it('parses #rgb and #rrggbb case-insensitively, with or without #', () => {
    expect(parseHexColor('#0f8')).toEqual({ r: 0, g: 255, b: 136 });
    expect(parseHexColor('064E3B')).toEqual({ r: 6, g: 78, b: 59 });
    expect(normalizeHexColor(' #ABC ')).toBe('#aabbcc');
  });

  it('rejects invalid colours', () => {
    for (const bad of ['', '#12', '#12345', '#ggg', 'red', '#1234567'])
      expect(parseHexColor(bad)).toBeNull();
  });
});

describe('WCAG contrast', () => {
  it('matches reference luminance and ratios', () => {
    expect(relativeLuminance(BLACK)).toBe(0);
    expect(relativeLuminance(WHITE)).toBeCloseTo(1, 10);
    expect(contrastRatio(BLACK, WHITE)).toBeCloseTo(21, 10);
    expect(contrastRatio(WHITE, BLACK)).toBeCloseTo(21, 10);
    expect(contrastRatio(WHITE, WHITE)).toBe(1);
    // #767676 on white is the classic 4.54:1 AA boundary grey.
    expect(contrastRatio({ r: 0x76, g: 0x76, b: 0x76 }, WHITE)).toBeCloseTo(4.54, 2);
  });

  it('classifies scan risk', () => {
    expect(assessColors(BLACK, WHITE).risk).toBe('ok');
    expect(assessColors(WHITE, { r: 17, g: 17, b: 17 }).risk).toBe('inverted');
    expect(assessColors({ r: 0x99, g: 0x99, b: 0x99 }, WHITE).risk).toBe('low-contrast');
    expect(assessColors({ r: 0xee, g: 0xee, b: 0xee }, WHITE).risk).toBe('low-contrast');
  });
});

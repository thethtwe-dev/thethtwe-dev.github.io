import { describe, expect, it } from 'vitest';

import { assessColors } from './contrast';

const BLACK = { r: 0, g: 0, b: 0 };
const WHITE = { r: 255, g: 255, b: 255 };

describe('QR colour risk', () => {
  it('classifies scan risk', () => {
    expect(assessColors(BLACK, WHITE).risk).toBe('ok');
    expect(assessColors(WHITE, { r: 17, g: 17, b: 17 }).risk).toBe('inverted');
    expect(assessColors({ r: 0x99, g: 0x99, b: 0x99 }, WHITE).risk).toBe('low-contrast');
    expect(assessColors({ r: 0xee, g: 0xee, b: 0xee }, WHITE).risk).toBe('low-contrast');
  });
});

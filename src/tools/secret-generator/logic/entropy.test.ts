import { describe, expect, it } from 'vitest';

import { entropyBits, STRENGTH_LABELS, STRENGTH_LEVELS, strengthFromEntropy } from './entropy';

describe('entropyBits', () => {
  it('is length × log2(pool)', () => {
    expect(entropyBits(2, 10)).toBe(10);
    expect(entropyBits(64, 21)).toBe(126);
    expect(entropyBits(88, 20)).toBeCloseTo(129.19, 2);
  });

  it('is 0 for degenerate pools or lengths', () => {
    expect(entropyBits(0, 20)).toBe(0);
    expect(entropyBits(1, 20)).toBe(0);
    expect(entropyBits(62, 0)).toBe(0);
  });
});

describe('strengthFromEntropy', () => {
  it.each([
    [0, 'weak'],
    [49.99, 'weak'],
    [50, 'fair'],
    [79.99, 'fair'],
    [80, 'strong'],
    [127.99, 'strong'],
    [128, 'very-strong'],
    [512, 'very-strong'],
  ] as const)('%f bits → %s', (bits, tier) => {
    expect(strengthFromEntropy(bits)).toBe(tier);
  });

  it('has a label and an increasing meter level per tier', () => {
    expect(Object.values(STRENGTH_LABELS)).toEqual(['Weak', 'Fair', 'Strong', 'Very Strong']);
    expect(Object.values(STRENGTH_LEVELS)).toEqual([1, 2, 3, 4]);
  });
});

/** Entropy and strength rating. */

export type StrengthTier = 'weak' | 'fair' | 'strong' | 'very-strong';

/** Lower bounds (bits) of each tier above `weak`. */
export const STRENGTH_THRESHOLDS = { fair: 50, strong: 80, veryStrong: 128 } as const;

export const STRENGTH_LABELS: Readonly<Record<StrengthTier, string>> = {
  weak: 'Weak',
  fair: 'Fair',
  strong: 'Strong',
  'very-strong': 'Very Strong',
};

/** 1–4, for segmented meters. */
export const STRENGTH_LEVELS: Readonly<Record<StrengthTier, 1 | 2 | 3 | 4>> = {
  weak: 1,
  fair: 2,
  strong: 3,
  'very-strong': 4,
};

/**
 * Entropy in bits of `length` symbols drawn uniformly and independently from a pool of
 * `poolSize` symbols: `length × log2(poolSize)`.
 */
export function entropyBits(poolSize: number, length: number): number {
  if (poolSize <= 1 || length <= 0) return 0;
  return length * Math.log2(poolSize);
}

/**
 * Weak < 50 bits ≤ Fair < 80 bits ≤ Strong < 128 bits ≤ Very Strong.
 * 128 bits is the conventional "infeasible to brute-force" bar for secrets and keys.
 */
export function strengthFromEntropy(bits: number): StrengthTier {
  if (bits >= STRENGTH_THRESHOLDS.veryStrong) return 'very-strong';
  if (bits >= STRENGTH_THRESHOLDS.strong) return 'strong';
  if (bits >= STRENGTH_THRESHOLDS.fair) return 'fair';
  return 'weak';
}

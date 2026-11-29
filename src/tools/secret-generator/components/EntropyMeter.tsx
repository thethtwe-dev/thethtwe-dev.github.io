import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import {
  STRENGTH_LABELS,
  STRENGTH_LEVELS,
  strengthFromEntropy,
  type StrengthTier,
} from '../logic/entropy';

const TONE: Readonly<Record<StrengthTier, { text: string; bar: string }>> = {
  weak: { text: 'text-danger', bar: 'bg-danger' },
  fair: { text: 'text-warning', bar: 'bg-warning' },
  strong: { text: 'text-accent', bar: 'bg-accent' },
  'very-strong': { text: 'text-accent', bar: 'bg-accent' },
};

const SEGMENTS = [1, 2, 3, 4] as const;

interface EntropyMeterProps {
  bits: number;
  detail?: ReactNode;
  /** Hide the strength rating (e.g. for identifiers, which aren't secrets). */
  showStrength?: boolean;
}

/** Entropy readout plus a 4-segment strength meter (discrete classes — no inline styles). */
export function EntropyMeter({ bits, detail, showStrength = true }: EntropyMeterProps) {
  const tier = strengthFromEntropy(bits);
  const level = STRENGTH_LEVELS[tier];
  const label = STRENGTH_LABELS[tier];
  const rounded = bits.toFixed(1);

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-fg-muted">Entropy</p>
        <p className="mt-0.5 font-mono text-lg text-fg tabular-nums">
          {rounded} <span className="text-sm text-fg-muted">bits</span>
        </p>
        {detail !== undefined && <p className="mt-0.5 text-xs text-fg-subtle">{detail}</p>}
      </div>
      {showStrength && (
        <div
          role="meter"
          aria-label="Strength"
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={level}
          aria-valuetext={`${label} (${rounded} bits)`}
          className="flex w-full flex-col gap-1.5 sm:w-44"
        >
          <span className={cn('text-sm font-medium sm:text-right', TONE[tier].text)}>{label}</span>
          <span aria-hidden="true" className="flex gap-1">
            {SEGMENTS.map((segment) => (
              <span
                key={segment}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors',
                  segment <= level ? TONE[tier].bar : 'bg-border',
                )}
              />
            ))}
          </span>
        </div>
      )}
    </div>
  );
}

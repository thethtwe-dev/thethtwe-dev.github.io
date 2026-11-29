import { useId } from 'react';

import { cn } from '@/utils/cn';

interface SwatchProps {
  /** Opaque `#rrggbb`. */
  hex: string;
  alpha?: number;
  className?: string;
}

/**
 * A colour swatch drawn in SVG: the fill is an SVG attribute, not a `style`, so it is CSP-safe.
 * A checkerboard underneath makes transparency visible. Decorative (aria-hidden).
 */
export function Swatch({ hex, alpha = 1, className }: SwatchProps) {
  const pattern = useId();
  return (
    <svg
      aria-hidden="true"
      className={cn('block', className)}
      preserveAspectRatio="none"
      viewBox="0 0 16 16"
    >
      <defs>
        <pattern id={pattern} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" className="fill-surface" />
          <rect width="4" height="4" className="fill-border-strong" />
          <rect x="4" y="4" width="4" height="4" className="fill-border-strong" />
        </pattern>
      </defs>
      {alpha < 1 && <rect width="16" height="16" fill={`url(#${pattern})`} />}
      <rect width="16" height="16" fill={hex} fillOpacity={alpha} />
    </svg>
  );
}

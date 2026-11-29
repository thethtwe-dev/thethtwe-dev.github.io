import type { ReactNode } from 'react';

import { CopyButton } from '@/components/ui/CopyButton';
import { cn } from '@/utils/cn';

interface ResultRowProps {
  label: ReactNode;
  /** Burmese name shown under the label. */
  myanmar?: string;
  value: string;
  copyValue: string;
  copyLabel: string;
  highlighted?: boolean;
}

/** One `<dt>/<dd>` pair in a results list, with a copy button for the plain value. */
export function ResultRow({
  label,
  myanmar,
  value,
  copyValue,
  copyLabel,
  highlighted = false,
}: ResultRowProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-md px-2 py-1.5',
        highlighted && 'bg-accent/10',
      )}
    >
      <dt className="min-w-0 text-sm text-fg">
        {label}
        {myanmar !== undefined && (
          <span lang="my" className="ml-2 text-xs text-fg-muted">
            {myanmar}
          </span>
        )}
      </dt>
      <dd className="flex min-w-0 items-center gap-1">
        <span className="font-mono text-sm break-all text-fg tabular-nums">{value}</span>
        <CopyButton
          iconOnly
          size="icon-sm"
          variant="ghost"
          label={copyLabel}
          value={copyValue}
          disabled={copyValue === ''}
        />
      </dd>
    </div>
  );
}

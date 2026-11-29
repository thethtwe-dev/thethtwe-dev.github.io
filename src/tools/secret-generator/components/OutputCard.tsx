import { RefreshCw, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import { cn } from '@/utils/cn';

interface OutputCardProps {
  /** Singular, lowercase noun for labels, e.g. "password" or "JWT secret". */
  itemLabel: string;
  values: readonly string[];
  /** Shown instead of the values (and disables Regenerate) when generation is impossible. */
  error?: string | null;
  /** Small monospace note beside the heading, e.g. "51 chars". */
  meta?: ReactNode;
  onRegenerate: () => void;
  onCopied: (values: readonly string[]) => void;
  footer: ReactNode;
}

export function OutputCard({
  itemLabel,
  values,
  error,
  meta,
  onRegenerate,
  onCopied,
  footer,
}: OutputCardProps) {
  const isBatch = values.length > 1;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-fg">Output</h3>
          {isBatch && !error && (
            <Badge variant="neutral" className="font-mono">
              {values.length}
            </Badge>
          )}
          {meta !== undefined && !error && (
            <span className="font-mono text-xs text-fg-subtle">{meta}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isBatch && !error && (
            <CopyButton
              value={values.join('\n')}
              label="Copy all"
              onCopyResult={(success) => {
                if (success) onCopied(values);
              }}
            />
          )}
          <Button variant="primary" size="sm" onClick={onRegenerate} disabled={Boolean(error)}>
            <RefreshCw aria-hidden="true" />
            Regenerate
          </Button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="flex items-start gap-2 px-5 py-8 text-sm text-danger">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : (
        <ol aria-label={`Generated ${itemLabel} values`} className="divide-y divide-border">
          {values.map((value, index) => (
            <li key={`${index}:${value}`} className="flex items-start gap-3 px-4 py-3 sm:px-5">
              {isBatch && (
                <span
                  aria-hidden="true"
                  className="w-5 shrink-0 text-right font-mono text-xs leading-6 text-fg-subtle tabular-nums"
                >
                  {index + 1}
                </span>
              )}
              <code
                className={cn(
                  'min-w-0 flex-1 font-mono break-all text-fg select-all',
                  isBatch ? 'text-sm leading-6' : 'text-base leading-7 sm:text-lg',
                )}
              >
                {value}
              </code>
              <CopyButton
                iconOnly
                value={value}
                label={isBatch ? `Copy ${itemLabel} ${index + 1}` : `Copy ${itemLabel}`}
                onCopyResult={(success) => {
                  if (success) onCopied([value]);
                }}
              />
            </li>
          ))}
        </ol>
      )}

      <div className="border-t border-border bg-surface-muted/40 px-4 py-4 sm:px-5">{footer}</div>
    </Card>
  );
}

import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';

import { formatNumber, type Outcome } from '../logic/percent';

interface ModeCardProps {
  title: string;
  description: string;
  /** The inputs, laid out by the caller. */
  children: ReactNode;
  /** null while an input is invalid (the fields show why). */
  outcome: Outcome | null;
  resultLabel: string;
}

const DIRECTION = {
  increase: { label: 'Increase', variant: 'accent', Icon: ArrowUpRight },
  decrease: { label: 'Decrease', variant: 'danger', Icon: ArrowDownRight },
  none: { label: 'No change', variant: 'neutral', Icon: Minus },
} as const;

export function ModeCard({ title, description, children, outcome, resultLabel }: ModeCardProps) {
  const result = outcome?.ok ? outcome.result : null;
  const value = result ? formatNumber(result.value) : null;
  const direction = result?.direction ? DIRECTION[result.direction] : null;

  return (
    <Card role="region" aria-label={title} className="flex flex-col">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        {children}
        <div
          role="status"
          aria-label={`${title} result`}
          className="mt-auto flex flex-col gap-2 rounded-lg bg-surface-muted px-4 py-3"
        >
          {result && value ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-fg-muted">{resultLabel}</span>
                {direction && (
                  <Badge variant={direction.variant}>
                    <direction.Icon aria-hidden="true" className="size-3" />
                    {direction.label}
                  </Badge>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <output className="font-mono text-2xl font-semibold break-all text-fg tabular-nums">
                  {value.display}
                  {result.unit}
                </output>
                <CopyButton
                  iconOnly
                  size="icon-sm"
                  variant="ghost"
                  label={`Copy ${resultLabel.toLowerCase()}`}
                  value={`${value.plain}${result.unit}`}
                />
              </div>
              {result.details.map((detail) => (
                <p key={detail.label} className="flex justify-between gap-2 text-sm text-fg-muted">
                  <span>{detail.label}</span>
                  <span className="font-mono text-fg tabular-nums">
                    {formatNumber(detail.value).display}
                    {detail.unit ?? ''}
                  </span>
                </p>
              ))}
              <p className="font-mono text-xs break-words text-fg-subtle">{result.formula}</p>
            </>
          ) : outcome && !outcome.ok ? (
            <p className="text-sm text-danger">{outcome.error}</p>
          ) : (
            <p className="text-sm text-fg-muted">Fix the highlighted field to see the result.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

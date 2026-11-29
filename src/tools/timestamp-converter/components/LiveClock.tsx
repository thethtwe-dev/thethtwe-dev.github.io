import { Pause, Play } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/utils/cn';

/** Live Unix seconds / milliseconds / UTC ISO, ticking every 100 ms until paused. */
export function LiveClock() {
  const [paused, setPaused] = useState(false);
  const now = useNow(100, { paused });
  const values = [
    { label: 'Unix seconds', value: String(Math.floor(now / 1000)) },
    { label: 'Unix milliseconds', value: String(now) },
    { label: 'UTC (ISO 8601)', value: new Date(now).toISOString() },
  ];

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-medium text-fg">
          <span
            aria-hidden="true"
            className={cn(
              'size-2 rounded-full',
              paused ? 'bg-fg-subtle' : 'bg-accent motion-safe:animate-pulse',
            )}
          />
          Current time{' '}
          {paused && <span className="text-xs font-normal text-fg-muted">(paused)</span>}
        </h2>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={paused}
          onClick={() => {
            setPaused((value) => !value);
          }}
        >
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          {paused ? 'Resume' : 'Pause'}
        </Button>
      </div>
      <dl aria-label="Current time values" className="mt-4 grid gap-3 sm:grid-cols-3">
        {values.map(({ label, value }) => (
          <div
            key={label}
            className="flex min-w-0 items-start justify-between gap-2 rounded-lg border border-border bg-surface-muted/40 px-3 py-2.5"
          >
            <div className="min-w-0">
              <dt className="text-xs text-fg-muted">{label}</dt>
              <dd className="mt-0.5 font-mono text-sm break-all text-fg tabular-nums">{value}</dd>
            </div>
            <CopyButton iconOnly value={value} label={`Copy ${label}`} />
          </div>
        ))}
      </dl>
    </Card>
  );
}

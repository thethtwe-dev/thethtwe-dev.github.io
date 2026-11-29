import { useMemo, useState } from 'react';

import { Card } from '@/components/ui/Card';

import { difference } from '../logic/difference';
import { parseTimestamp, type UnitOverride } from '../logic/parse';
import { OutputRow } from './OutputRow';
import { TimestampInput } from './TimestampInput';

const WEEK_SECONDS = 7 * 24 * 3600;

export function DifferencePanel() {
  const [a, setA] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [b, setB] = useState(() => String(Math.floor(Date.now() / 1000) + WEEK_SECONDS));
  const [overrideA, setOverrideA] = useState<UnitOverride>('auto');
  const [overrideB, setOverrideB] = useState<UnitOverride>('auto');
  const resultA = useMemo(() => parseTimestamp(a, overrideA), [a, overrideA]);
  const resultB = useMemo(() => parseTimestamp(b, overrideB), [b, overrideB]);
  const diff = resultA.ok && resultB.ok ? difference(resultA.instant, resultB.instant) : null;

  return (
    <div className="flex flex-col gap-6">
      <Card className="grid gap-6 p-5 md:grid-cols-2">
        <TimestampInput
          label="Timestamp A"
          value={a}
          onChange={setA}
          override={overrideA}
          onOverrideChange={setOverrideA}
          result={resultA}
        />
        <TimestampInput
          label="Timestamp B"
          value={b}
          onChange={setB}
          override={overrideB}
          onOverrideChange={setOverrideB}
          result={resultB}
        />
      </Card>
      {diff ? (
        <Card className="overflow-hidden">
          <h3
            className="border-b border-border px-5 py-3 text-sm font-medium text-fg"
            role="status"
            aria-live="polite"
          >
            {diff.direction === 0
              ? 'A and B are the same instant'
              : `B is ${diff.human} ${diff.direction > 0 ? 'after' : 'before'} A`}
          </h3>
          <dl aria-label="Difference totals" className="divide-y divide-border">
            <OutputRow label="Breakdown" value={diff.human} />
            <OutputRow label="Total seconds" value={diff.totalSeconds} note="B − A" />
            <OutputRow label="Total milliseconds" value={diff.totalMilliseconds} note="B − A" />
          </dl>
        </Card>
      ) : (
        <p className="rounded-xl border border-dashed border-border-strong px-5 py-10 text-center text-sm text-fg-muted">
          Enter two valid timestamps to compare them.
        </p>
      )}
    </div>
  );
}

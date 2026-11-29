import { Card } from '@/components/ui/Card';
import { useNow } from '@/hooks/useNow';

import { formatInstant } from '../logic/format';
import type { Instant } from '../logic/instant';
import { OutputRow } from './OutputRow';

export function OutputsCard({ instant, localZone }: { instant: Instant; localZone: string }) {
  const now = useNow(1000);
  const out = formatInstant(instant, { timeZone: localZone, nowMs: now });
  const rows = [
    { label: 'Unix seconds', value: out.unixSeconds },
    { label: 'Unix milliseconds', value: out.unixMilliseconds },
    { label: 'Unix microseconds', value: out.unixMicroseconds },
    { label: 'ISO 8601 (UTC)', value: out.isoUtc },
    { label: 'ISO 8601 (local)', value: out.isoLocal, note: localZone },
    { label: 'RFC 2822 (local)', value: out.rfc2822 },
    { label: 'SQL datetime (UTC)', value: out.sqlUtc },
    { label: 'Relative', value: out.relative },
  ];
  return (
    <Card className="overflow-hidden">
      <h3 className="border-b border-border px-5 py-3 text-sm font-medium text-fg">Formats</h3>
      <dl aria-label="Formatted timestamps" className="divide-y divide-border">
        {rows.map((row) => (
          <OutputRow key={row.label} {...row} />
        ))}
      </dl>
    </Card>
  );
}

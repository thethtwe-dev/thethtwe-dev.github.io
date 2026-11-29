import { useMemo, useState } from 'react';

import { Card } from '@/components/ui/Card';

import { toEpochMs } from '../logic/instant';
import { parseTimestamp, type UnitOverride } from '../logic/parse';
import { DateTimePicker } from './DateTimePicker';
import { nowInSeconds } from './options';
import { OutputsCard } from './OutputsCard';
import { TimestampInput } from './TimestampInput';
import { ZonesCard } from './ZonesCard';

export function ConvertPanel({ localZone }: { localZone: string }) {
  const [input, setInput] = useState(nowInSeconds);
  const [override, setOverride] = useState<UnitOverride>('auto');
  const result = useMemo(() => parseTimestamp(input, override), [input, override]);
  const epochMs = result.ok ? toEpochMs(result.instant) : null;

  return (
    <div className="flex flex-col gap-6">
      <Card className="grid gap-6 p-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <TimestampInput
          label="Timestamp or date"
          value={input}
          onChange={setInput}
          override={override}
          onOverrideChange={setOverride}
          result={result}
        />
        <DateTimePicker
          epochMs={epochMs}
          localZone={localZone}
          onPick={(seconds) => {
            setInput(seconds);
            setOverride('auto');
          }}
        />
      </Card>
      {result.ok && epochMs !== null ? (
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          <OutputsCard instant={result.instant} localZone={localZone} />
          <ZonesCard epochMs={epochMs} localZone={localZone} />
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border-strong px-5 py-10 text-center text-sm text-fg-muted">
          Enter a timestamp or date above to see every format and time zone.
        </p>
      )}
    </div>
  );
}

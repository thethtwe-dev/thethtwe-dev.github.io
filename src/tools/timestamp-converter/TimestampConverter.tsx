import { useState } from 'react';

import { Tabs } from '@/components/ui/Tabs';

import { ConvertPanel } from './components/ConvertPanel';
import { DifferencePanel } from './components/DifferencePanel';
import { LiveClock } from './components/LiveClock';
import { localTimeZone } from './logic/timezones';

type Mode = 'convert' | 'difference';

/**
 * Timestamp Converter — live clock, smart timestamp/date parsing (s/ms/µs/ns, ISO 8601,
 * RFC 2822), every common output format, a world-clock table and date differences.
 * Uses only `Intl` and `Date`; nothing is stored.
 */
export default function TimestampConverter() {
  const [mode, setMode] = useState<Mode>('convert');
  const [localZone] = useState(localTimeZone);

  return (
    <div className="flex flex-col gap-6">
      <LiveClock />
      <Tabs
        label="Mode"
        value={mode}
        onValueChange={setMode}
        items={[
          { value: 'convert', label: 'Convert', content: <ConvertPanel localZone={localZone} /> },
          { value: 'difference', label: 'Difference', content: <DifferencePanel /> },
        ]}
      />
    </div>
  );
}

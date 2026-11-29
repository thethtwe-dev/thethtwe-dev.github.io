import { useId, useState } from 'react';

import { fieldClasses } from '@/components/ui/fieldStyles';
import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { cn } from '@/utils/cn';

import { toDateTimeLocalValue } from '../logic/format';
import { localEpochMs, utcEpochMs } from '../logic/parse';

type PickerZone = 'local' | 'utc';

const ZONE_OPTIONS: readonly Option<PickerZone>[] = [
  { value: 'local', label: 'Local' },
  { value: 'utc', label: 'UTC' },
];

const DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/;

interface DateTimePickerProps {
  /** Current instant in epoch ms, or null when the input is invalid. */
  epochMs: number | null;
  localZone: string;
  /** Called with Unix seconds when the user picks a date/time. */
  onPick: (unixSeconds: string) => void;
}

/** Native date-time picker (to the second) that reads and writes the shared timestamp. */
export function DateTimePicker({ epochMs, localZone, onPick }: DateTimePickerProps) {
  const id = useId();
  const [zone, setZone] = useState<PickerZone>('local');
  const value =
    epochMs === null ? '' : toDateTimeLocalValue(epochMs, zone === 'utc' ? 'UTC' : localZone);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-sm font-medium text-fg">
          Date &amp; time
        </label>
        <input
          id={id}
          type="datetime-local"
          step={1}
          value={value}
          onChange={(event) => {
            const match = DATETIME_PATTERN.exec(event.currentTarget.value);
            if (!match) return;
            // Seconds are optional in datetime-local values ("…T12:00" at :00).
            const [, y = 0, mo = 1, d = 1, h = 0, mi = 0, s = 0] = match.map((part) =>
              Number(part || 0),
            );
            const ms = (zone === 'utc' ? utcEpochMs : localEpochMs)(y, mo, d, h, mi, s);
            onPick(String(Math.floor(ms / 1000)));
          }}
          className={cn('h-9 px-3', fieldClasses())}
        />
        <p className="text-xs text-fg-muted">
          {zone === 'utc' ? 'Interpreted as UTC.' : `Interpreted in your time zone (${localZone}).`}
        </p>
      </div>
      <OptionGroup
        legend="Picker time zone"
        options={ZONE_OPTIONS}
        value={zone}
        onValueChange={setZone}
      />
    </div>
  );
}

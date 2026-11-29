import { Plus, RotateCcw, X } from 'lucide-react';
import { useId, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';

import {
  describeZone,
  initialTimeZones,
  isValidTimeZone,
  listTimeZones,
  modernTimeZoneName,
} from '../logic/timezones';

interface ZonesCardProps {
  epochMs: number;
  localZone: string;
}

/** World clock for the selected instant; zones can be added/removed for this session. */
export function ZonesCard({ epochMs, localZone }: ZonesCardProps) {
  const listId = useId();
  const [allZones] = useState(listTimeZones);
  const [zones, setZones] = useState(() => initialTimeZones(localZone));
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  function addZone() {
    const name = modernTimeZoneName(query.trim());
    if (!isValidTimeZone(name)) {
      setError('Unknown time zone — pick one from the list, e.g. Asia/Bangkok.');
      return;
    }
    if (zones.includes(name)) {
      setError(`${name} is already in the list.`);
      return;
    }
    setZones((previous) => [...previous, name]);
    setQuery('');
    setError(null);
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3">
        <h3 className="text-sm font-medium text-fg">Time zones</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setZones(initialTimeZones(localZone));
            setError(null);
          }}
        >
          <RotateCcw aria-hidden="true" />
          Reset
        </Button>
      </div>
      <ul aria-label="Time zones" className="divide-y divide-border">
        {zones.map((zone) => {
          const row = describeZone(epochMs, zone, localZone);
          return (
            <li key={zone} className="flex items-center gap-3 px-5 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium text-fg">
                  {row.city}
                  {zone === localZone && <Badge variant="accent">Local</Badge>}
                </p>
                <p className="truncate font-mono text-xs text-fg-subtle">
                  {zone} · {row.offset}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm text-fg tabular-nums">{row.time}</p>
                <p className="text-xs text-fg-muted">
                  {row.date}
                  {row.dayShift !== 0 && (
                    <span className="ml-1 font-mono text-fg-subtle">
                      ({row.dayShift > 0 ? '+1d' : '−1d'})
                    </span>
                  )}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${zone}`}
                title="Remove"
                onClick={() => {
                  setZones((previous) => previous.filter((item) => item !== zone));
                }}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          );
        })}
      </ul>
      <div className="flex items-start gap-2 border-t border-border bg-surface-muted/40 px-5 py-4">
        <TextField
          label="Add a time zone"
          className="min-w-0 flex-1"
          list={listId}
          placeholder="Search, e.g. Bangkok or Europe/Paris"
          value={query}
          error={error}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addZone();
            }
          }}
        />
        <Button variant="outline" className="mt-6" onClick={addZone} disabled={query.trim() === ''}>
          <Plus aria-hidden="true" />
          Add
        </Button>
        <datalist id={listId}>
          {allZones.map((zone) => (
            <option key={zone} value={zone} />
          ))}
        </datalist>
      </div>
    </Card>
  );
}

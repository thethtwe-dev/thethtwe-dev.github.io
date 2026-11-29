import { ChevronDown, History, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import { Toggle } from '@/components/ui/Toggle';
import { cn } from '@/utils/cn';

import { HISTORY_LIMIT, type HistoryEntry, maskSecret } from '../logic/history';

const TIME_FORMAT = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

interface SessionHistoryProps {
  entries: readonly HistoryEntry[];
  onClear: () => void;
}

/**
 * Collapsible, masked-by-default list of recent values. Lives in React state only:
 * nothing is written to storage, and it is gone on reload or when leaving the tool.
 */
export function SessionHistory({ entries, onClear }: SessionHistoryProps) {
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const regionId = useId();
  const isEmpty = entries.length === 0;

  return (
    <Card>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={regionId}
          onClick={() => {
            setOpen((value) => !value);
          }}
          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-5 py-4 text-left"
        >
          <span className="flex items-center gap-2.5">
            <History aria-hidden="true" className="size-4 text-fg-muted" />
            <span className="text-sm font-medium text-fg">Session history</span>
            <Badge variant="neutral" className="font-mono">
              {entries.length}
            </Badge>
          </span>
          <span className="flex items-center gap-3 text-xs text-fg-subtle">
            <span className="hidden sm:inline">In memory only · cleared on reload</span>
            <ChevronDown
              aria-hidden="true"
              className={cn('size-4 transition-transform', open && 'rotate-180')}
            />
          </span>
        </button>
      </h2>

      <div id={regionId} hidden={!open} className="border-t border-border">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <Toggle
            label="Reveal values"
            checked={revealed}
            disabled={isEmpty}
            onCheckedChange={setRevealed}
          />
          <Button
            variant="ghost"
            size="sm"
            disabled={isEmpty}
            onClick={() => {
              onClear();
              setRevealed(false);
            }}
          >
            <Trash2 aria-hidden="true" />
            Clear history
          </Button>
        </div>

        {isEmpty ? (
          <p className="px-5 pb-5 text-sm text-fg-muted">
            Nothing yet. Values you regenerate or copy appear here — the last {HISTORY_LIMIT}, kept
            only in this page’s memory.
          </p>
        ) : (
          <ol
            aria-label="History entries"
            className="divide-y divide-border border-t border-border"
          >
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  {revealed ? (
                    <code className="block font-mono text-sm break-all text-fg">{entry.value}</code>
                  ) : (
                    <>
                      <span
                        aria-hidden="true"
                        className="block truncate font-mono text-sm tracking-wider text-fg-subtle"
                      >
                        {maskSecret(entry.value)}
                      </span>
                      <span className="sr-only">Hidden value</span>
                    </>
                  )}
                  <p className="mt-0.5 text-xs text-fg-muted">
                    {entry.label} · {entry.value.length} chars ·{' '}
                    <time dateTime={new Date(entry.createdAt).toISOString()}>
                      {TIME_FORMAT.format(entry.createdAt)}
                    </time>
                  </p>
                </div>
                <CopyButton
                  iconOnly
                  value={entry.value}
                  label={`Copy ${entry.label} from history`}
                />
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}

import { ArrowDown, ArrowUp, FileText, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export interface FileListItem {
  id: string;
  name: string;
  detail: ReactNode;
  /** `blob:` URL of a thumbnail (images); a document icon otherwise. */
  thumbnail?: string;
  error?: string | null;
}

interface FileListProps {
  label: string;
  items: readonly FileListItem[];
  onMove: (id: string, offset: -1 | 1) => void;
  onRemove: (id: string) => void;
}

/**
 * Ordered list with Move up / Move down / Remove per row. Move buttons at the ends use
 * `aria-disabled` (not `disabled`) so keyboard focus stays on the button that just moved.
 */
export function FileList({ label, items, onMove, onRemove }: FileListProps) {
  const [announcement, setAnnouncement] = useState('');

  function move(item: FileListItem, index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= items.length) return;
    onMove(item.id, offset);
    setAnnouncement(
      `${item.name} moved to position ${String(target + 1)} of ${String(items.length)}.`,
    );
  }

  return (
    <div>
      <ol aria-label={label} className="flex flex-col gap-2">
        {items.map((item, index) => {
          const first = index === 0;
          const last = index === items.length - 1;
          return (
            <li
              key={item.id}
              className={cn(
                'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-lg border p-2.5 sm:grid-cols-[auto_minmax(0,1fr)_auto]',
                item.error ? 'border-danger/40' : 'border-border',
              )}
            >
              <div className="flex items-center gap-2">
                <span className="w-5 text-right font-mono text-xs text-fg-subtle tabular-nums">
                  {index + 1}
                </span>
                {item.thumbnail === undefined ? (
                  <span className="flex size-10 items-center justify-center rounded-md border border-border bg-surface-muted">
                    <FileText aria-hidden="true" className="size-5 text-fg-muted" />
                  </span>
                ) : (
                  <img
                    src={item.thumbnail}
                    alt=""
                    decoding="async"
                    className="size-10 rounded-md border border-border bg-surface-muted object-cover"
                  />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-fg" title={item.name}>
                  {item.name}
                </p>
                <p className="font-mono text-xs text-fg-muted tabular-nums">{item.detail}</p>
                {item.error && <p className="mt-0.5 text-xs text-danger">{item.error}</p>}
              </div>
              <div className="col-start-2 flex items-center gap-1 sm:col-start-3">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Move ${item.name} up`}
                  aria-disabled={first}
                  onClick={() => {
                    move(item, index, -1);
                  }}
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Move ${item.name} down`}
                  aria-disabled={last}
                  onClick={() => {
                    move(item, index, 1);
                  }}
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => {
                    onRemove(item.id);
                    setAnnouncement(`${item.name} removed.`);
                  }}
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

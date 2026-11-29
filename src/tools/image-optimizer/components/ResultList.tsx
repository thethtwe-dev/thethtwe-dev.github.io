import { Download, LoaderCircle, X } from 'lucide-react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { downloadBlob } from '@/utils/download';
import { formatBytes } from '@/utils/format';

import type { BatchItem } from '../batch';
import { computeSavings, FORMAT_INFO } from '../logic/output';
import type { Size } from '../logic/resize';

/** Non-breaking spaces keep `1600 × 1200` on one line when the row wraps. */
const formatSize = ({ width, height }: Size) => `${String(width)}\u00a0×\u00a0${String(height)}`;

export function SavingsBadge({ original, output }: { original: number; output: number }) {
  const savings = computeSavings(original, output);
  if (savings.larger) {
    return <Badge variant="warning">{`${String(Math.abs(savings.percent))}% larger`}</Badge>;
  }
  if (savings.percent === 0) return <Badge>Same size</Badge>;
  return <Badge variant="accent">{`${String(savings.percent)}% smaller`}</Badge>;
}

interface ResultListProps {
  items: readonly BatchItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
}

export function ResultList({ items, selectedId, onSelect, onRemove }: ResultListProps) {
  return (
    <ul className="flex flex-col gap-2" aria-label="Images">
      {items.map((item) => {
        const { result } = item;
        const selected = item.id === selectedId;
        const processing = item.status === 'processing';
        return (
          <li
            key={item.id}
            className={cn(
              'flex items-start gap-3 rounded-lg border p-2.5 transition-colors',
              selected ? 'border-accent/50 bg-accent/5' : 'border-border',
            )}
          >
            <button
              type="button"
              aria-label={`Preview ${item.file.name}`}
              aria-pressed={selected}
              onClick={() => {
                onSelect(item.id);
              }}
              className="shrink-0 cursor-pointer overflow-hidden rounded-md border border-border bg-surface-muted"
            >
              <img
                src={item.originalUrl}
                alt=""
                decoding="async"
                className="size-14 object-cover"
              />
            </button>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-fg" title={item.file.name}>
                {item.file.name}
              </p>
              <dl className="mt-0.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 font-mono text-xs text-fg-muted tabular-nums">
                <dt className="text-fg-subtle">Before</dt>
                <dd>
                  {formatBytes(item.file.size)}
                  {result ? ` · ${formatSize(result.source)}` : ''}
                </dd>
                <dt className="text-fg-subtle">After</dt>
                <dd className={cn(processing && result && 'opacity-60')}>
                  {result
                    ? `${formatBytes(result.blob.size)} · ${formatSize(result.size)} · ${FORMAT_INFO[result.format].label}`
                    : '—'}
                </dd>
              </dl>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                {processing ? (
                  <span className="inline-flex items-center gap-1.5 text-fg-muted">
                    <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
                    Optimizing…
                  </span>
                ) : item.status === 'error' ? (
                  <span className="text-danger">{item.error}</span>
                ) : (
                  result && <SavingsBadge original={item.file.size} output={result.blob.size} />
                )}
                {!processing && result?.fellBack && (
                  <span className="text-warning">
                    This browser can’t encode that format; saved as{' '}
                    {FORMAT_INFO[result.format].label}.
                  </span>
                )}
                {item.file.type === 'image/gif' && (
                  <span className="text-fg-muted">
                    GIFs are saved as a still image (first frame).
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={result ? `Download ${result.fileName}` : `Download ${item.file.name}`}
                disabled={!result || processing}
                onClick={() => {
                  if (result) downloadBlob(result.blob, result.fileName);
                }}
              >
                <Download aria-hidden="true" />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Remove ${item.file.name}`}
                onClick={() => {
                  onRemove(item.id);
                }}
              >
                <X aria-hidden="true" />
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

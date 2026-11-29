import { useState } from 'react';

import { OptionGroup } from '@/components/ui/OptionGroup';
import { formatBytes } from '@/utils/format';

import type { BatchItem } from '../batch';
import { FORMAT_INFO } from '../logic/output';
import { SavingsBadge } from './ResultList';

type Side = 'before' | 'after';

const SIDE_OPTIONS = [
  { value: 'before', label: 'Before' },
  { value: 'after', label: 'After' },
] as const satisfies readonly { value: Side; label: string }[];

export function PreviewPanel({ item }: { item: BatchItem }) {
  const [side, setSide] = useState<Side>('after');
  const { result } = item;
  const showAfter = side === 'after';
  const src = showAfter ? result?.url : item.originalUrl;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <OptionGroup<Side>
          legend={<span className="sr-only">Compare</span>}
          options={SIDE_OPTIONS}
          value={side}
          onValueChange={setSide}
        />
        {result && item.status !== 'processing' && (
          <SavingsBadge original={item.file.size} output={result.blob.size} />
        )}
      </div>
      <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-muted sm:h-80">
        {src === undefined ? (
          <p className="px-4 text-center text-sm text-fg-muted">
            {item.status === 'error' ? item.error : 'Optimizing…'}
          </p>
        ) : (
          <img
            src={src}
            alt={`${showAfter ? 'Optimized' : 'Original'} ${item.file.name}`}
            className="max-h-full max-w-full object-contain"
          />
        )}
      </div>
      <p className="font-mono text-xs text-fg-muted tabular-nums">
        {showAfter
          ? result
            ? `${result.fileName} · ${String(result.size.width)} × ${String(result.size.height)} · ${formatBytes(result.blob.size)} · ${FORMAT_INFO[result.format].label}`
            : 'No optimized image yet'
          : `${item.file.name} · ${result ? `${String(result.source.width)} × ${String(result.source.height)} · ` : ''}${formatBytes(item.file.size)}`}
      </p>
    </div>
  );
}

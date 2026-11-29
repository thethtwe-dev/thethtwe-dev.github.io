import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import type { ViewItem, ViewLine } from '../logic/view';
import { LineText } from './LineText';

/** Rendering stops after this many lines; the patch download always has everything. */
export const MAX_RENDERED_LINES = 3000;

const ROW = 'font-mono text-[13px] leading-6';
const NUMBER = 'select-none pr-2 text-right text-fg-subtle tabular-nums';
const TEXT = 'min-w-0 pr-3 break-all whitespace-pre-wrap';
const TONE = {
  removed: { row: 'bg-danger/10', sign: 'text-danger', label: 'Removed: ' },
  added: { row: 'bg-accent/10', sign: 'text-accent', label: 'Added: ' },
  none: { row: '', sign: 'text-fg-subtle', label: '' },
} as const;

function SkipRow({ count }: { count: number }) {
  return (
    <div className="bg-surface-muted/60 px-4 py-1 text-center font-mono text-xs text-fg-subtle">
      ⋯ {count.toLocaleString('en-US')} unchanged {count === 1 ? 'line' : 'lines'}
    </div>
  );
}

function Truncated({ total }: { total: number }) {
  return (
    <p className="border-t border-border px-4 py-3 text-center text-xs text-fg-muted">
      Showing the first {MAX_RENDERED_LINES.toLocaleString('en-US')} of{' '}
      {total.toLocaleString('en-US')} lines. Download the patch for the full diff.
    </p>
  );
}

function countLines(items: readonly ViewItem[]): number {
  return items.reduce(
    (sum, item) =>
      sum +
      (item.kind === 'change'
        ? item.deleted.length + item.inserted.length
        : item.kind === 'equal'
          ? 1
          : 0),
    0,
  );
}

function UnifiedLine({
  oldLine,
  newLine,
  line,
  tone,
}: {
  oldLine?: number;
  newLine?: number;
  line: Pick<ViewLine, 'text' | 'segments'>;
  tone: keyof typeof TONE;
}) {
  return (
    <div
      className={cn('grid grid-cols-[2.75rem_2.75rem_1.5rem_minmax(0,1fr)]', ROW, TONE[tone].row)}
    >
      <span className={NUMBER}>{oldLine ?? ''}</span>
      <span className={NUMBER}>{newLine ?? ''}</span>
      <span aria-hidden="true" className={cn('text-center select-none', TONE[tone].sign)}>
        {tone === 'removed' ? '−' : tone === 'added' ? '+' : ' '}
      </span>
      <span className={TEXT}>
        {TONE[tone].label && <span className="sr-only">{TONE[tone].label}</span>}
        <LineText text={line.text} segments={line.segments} tone={tone} />
      </span>
    </div>
  );
}

export function UnifiedView({ items }: { items: readonly ViewItem[] }) {
  const rows: ReactNode[] = [];
  let rendered = 0;
  for (const [index, item] of items.entries()) {
    if (rendered >= MAX_RENDERED_LINES) break;
    if (item.kind === 'skip') rows.push(<SkipRow key={index} count={item.count} />);
    else if (item.kind === 'equal') {
      rendered += 1;
      rows.push(
        <UnifiedLine
          key={index}
          oldLine={item.oldLine}
          newLine={item.newLine}
          line={{ text: item.oldText }}
          tone="none"
        />,
      );
    } else {
      item.deleted.forEach((line) =>
        rows.push(
          <UnifiedLine
            key={`${index}-d${line.line}`}
            oldLine={line.line}
            line={line}
            tone="removed"
          />,
        ),
      );
      item.inserted.forEach((line) =>
        rows.push(
          <UnifiedLine
            key={`${index}-i${line.line}`}
            newLine={line.line}
            line={line}
            tone="added"
          />,
        ),
      );
      rendered += item.deleted.length + item.inserted.length;
    }
  }
  const total = countLines(items);
  return (
    <div role="region" aria-label="Unified diff" className="relative overflow-hidden">
      {rows}
      {total > MAX_RENDERED_LINES && <Truncated total={total} />}
    </div>
  );
}

function SplitCell({
  line,
  tone,
}: {
  line?: ViewLine | { line: number; text: string };
  tone: keyof typeof TONE;
}) {
  if (!line) return <div className="bg-surface-muted/40" aria-hidden="true" />;
  return (
    <div className={cn('grid grid-cols-[2.75rem_1.25rem_minmax(0,1fr)]', ROW, TONE[tone].row)}>
      <span className={NUMBER}>{line.line}</span>
      <span aria-hidden="true" className={cn('text-center select-none', TONE[tone].sign)}>
        {tone === 'removed' ? '−' : tone === 'added' ? '+' : ' '}
      </span>
      <span className={TEXT}>
        {TONE[tone].label && <span className="sr-only">{TONE[tone].label}</span>}
        <LineText
          text={line.text}
          segments={'segments' in line ? line.segments : undefined}
          tone={tone}
        />
      </span>
    </div>
  );
}

export function SplitView({ items }: { items: readonly ViewItem[] }) {
  const rows: ReactNode[] = [];
  let rendered = 0;
  for (const [index, item] of items.entries()) {
    if (rendered >= MAX_RENDERED_LINES) break;
    if (item.kind === 'skip') {
      rows.push(
        <div key={index} className="col-span-2">
          <SkipRow count={item.count} />
        </div>,
      );
    } else if (item.kind === 'equal') {
      rendered += 1;
      rows.push(
        <SplitCell
          key={`${index}-l`}
          line={{ line: item.oldLine, text: item.oldText }}
          tone="none"
        />,
        <SplitCell
          key={`${index}-r`}
          line={{ line: item.newLine, text: item.newText }}
          tone="none"
        />,
      );
    } else {
      const height = Math.max(item.deleted.length, item.inserted.length);
      for (let i = 0; i < height; i += 1) {
        rows.push(
          <SplitCell key={`${index}-l${i}`} line={item.deleted[i]} tone="removed" />,
          <SplitCell key={`${index}-r${i}`} line={item.inserted[i]} tone="added" />,
        );
      }
      rendered += item.deleted.length + item.inserted.length;
    }
  }
  const total = countLines(items);
  return (
    // `relative` makes this the containing block of the sr-only labels inside, so they are
    // clipped by the scroll box instead of widening the page on narrow screens.
    <div role="region" aria-label="Side-by-side diff" className="relative overflow-x-auto">
      <div className="grid min-w-[40rem] grid-cols-2 divide-x divide-border">
        <p className="border-b border-border px-3 py-1.5 text-xs font-medium text-fg-muted">
          Original
        </p>
        <p className="border-b border-border px-3 py-1.5 text-xs font-medium text-fg-muted">
          Modified
        </p>
        {rows}
      </div>
      {total > MAX_RENDERED_LINES && <Truncated total={total} />}
    </div>
  );
}

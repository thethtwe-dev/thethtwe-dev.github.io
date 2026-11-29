import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { Card } from './Card';
import { CopyButton } from './CopyButton';

export interface CodeBlockProps {
  title: ReactNode;
  /** Accessible name for the scrollable code region. */
  label: string;
  code: string;
  /** Extra controls left of the copy button (e.g. a download button). */
  actions?: ReactNode;
  /** Small element after the title (e.g. a badge). */
  badge?: ReactNode;
  className?: string;
}

/** Titled, scrollable, copyable monospace output. */
export function CodeBlock({ title, label, code, actions, badge, className }: CodeBlockProps) {
  return (
    <Card className={cn('flex min-w-0 flex-col overflow-hidden', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="text-sm font-medium text-fg">{title}</h3>
          {badge}
        </div>
        <div className="flex items-center gap-1.5">
          {actions}
          <CopyButton value={code} label="Copy" />
        </div>
      </div>
      <pre
        tabIndex={0}
        aria-label={label}
        className="max-h-[28rem] min-h-20 overflow-auto p-4 font-mono text-[13px] leading-6 text-fg"
      >
        <code>{code}</code>
      </pre>
    </Card>
  );
}

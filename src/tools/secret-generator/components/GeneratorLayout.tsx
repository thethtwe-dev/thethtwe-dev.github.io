import type { ReactNode } from 'react';

import { Card } from '@/components/ui/Card';

/**
 * Output first (DOM and visual order match), options beside it on wide screens. The output
 * stays in view (sticky) while scrolling through a tall options column.
 */
export function GeneratorLayout({ output, options }: { output: ReactNode; options: ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <div className="min-w-0 lg:sticky lg:top-20">{output}</div>
      <Card>
        <h3 className="border-b border-border px-5 py-3 text-sm font-medium text-fg">Options</h3>
        <div className="flex flex-col gap-6 p-5">{options}</div>
      </Card>
    </div>
  );
}

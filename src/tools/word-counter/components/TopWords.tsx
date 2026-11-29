import { ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Toggle } from '@/components/ui/Toggle';

import { topWords } from '../logic/frequency';

interface TopWordsProps {
  text: string;
  totalWords: number;
}

/** Collapsible frequency table (native `<details>`, so it is keyboard-accessible for free). */
export function TopWords({ text, totalWords }: TopWordsProps) {
  const [ignoreStopWords, setIgnoreStopWords] = useState(true);
  const rows = useMemo(() => topWords(text, { ignoreStopWords }), [text, ignoreStopWords]);

  return (
    <details className="group rounded-xl border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 text-base font-semibold text-fg [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden="true"
          className="size-4 text-fg-muted transition-transform group-open:rotate-90"
        />
        Top words
      </summary>
      <div className="flex flex-col gap-4 border-t border-border px-5 py-4">
        <Toggle
          label="Ignore common English words"
          description="Hides words like “the”, “and” and “of”."
          checked={ignoreStopWords}
          onCheckedChange={setIgnoreStopWords}
        />
        {rows.length === 0 ? (
          <p className="text-sm text-fg-muted">No words to rank yet.</p>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-fg-muted">
                  <th scope="col" className="w-10 py-2 pr-3 font-medium">
                    #
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Word
                  </th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">
                    Count
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Share
                  </th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {rows.map((row, index) => (
                  <tr key={row.word} className="border-b border-border last:border-0">
                    <td className="py-1.5 pr-3 text-fg-subtle">{index + 1}</td>
                    <td className="py-1.5 pr-3 break-all text-fg">{row.word}</td>
                    <td className="py-1.5 pr-3 text-right text-fg">{row.count}</td>
                    <td className="py-1.5 text-right text-fg-muted">
                      {totalWords > 0 ? `${((row.count / totalWords) * 100).toFixed(1)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </details>
  );
}

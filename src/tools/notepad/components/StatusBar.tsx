import { cn } from '@/utils/cn';

import { EOL_LABELS, type CursorPosition, type DocumentStats, type Eol } from '../logic/text';

interface StatusBarProps {
  position: CursorPosition;
  selected: number;
  stats: DocumentStats;
  eol: Eol;
  /** Linked file name, or null. */
  fileName: string | null;
  unsavedFile: boolean;
  persistence: string;
  persistenceWarning: boolean;
}

const number = new Intl.NumberFormat('en-US');

function plural(count: number, word: string) {
  return `${number.format(count)} ${word}${count === 1 ? '' : 's'}`;
}

/** Classic editor status bar: caret, counts, line endings, encoding and where the text is saved. */
export function StatusBar({
  position,
  selected,
  stats,
  eol,
  fileName,
  unsavedFile,
  persistence,
  persistenceWarning,
}: StatusBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-surface-muted/60 px-3 py-1.5 font-mono text-xs text-fg-muted tabular-nums">
      <span>
        Ln {number.format(position.line)}, Col {number.format(position.column)}
        {selected > 0 && ` (${number.format(selected)} selected)`}
      </span>
      <span>{plural(stats.words, 'word')}</span>
      <span>{plural(stats.characters, 'character')}</span>
      <span>{plural(stats.lines, 'line')}</span>
      <span title={eol === 'crlf' ? 'Windows line endings' : 'macOS / Linux line endings'}>
        {EOL_LABELS[eol]}
      </span>
      <span>UTF-8</span>
      <span className="flex min-w-0 items-center gap-3 sm:ml-auto">
        {fileName !== null && (
          <span className="flex min-w-0 items-center gap-1.5 text-fg" title={fileName}>
            <span className="truncate">{fileName}</span>
            {unsavedFile && (
              <>
                <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-accent" />
                <span className="sr-only">(unsaved changes)</span>
              </>
            )}
          </span>
        )}
        <span role="status" className={cn(persistenceWarning && 'text-warning')}>
          {persistence}
        </span>
      </span>
    </div>
  );
}

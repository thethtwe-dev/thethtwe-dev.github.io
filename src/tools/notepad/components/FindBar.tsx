import { CaseSensitive, ChevronDown, ChevronUp, WholeWord, X } from 'lucide-react';
import { type ReactNode, type RefObject, useEffect } from 'react';

import { Button } from '@/components/ui/Button';
import { fieldClasses, SENSITIVE_FIELD_PROPS } from '@/components/ui/fieldStyles';
import { cn } from '@/utils/cn';

import type { SearchOptions } from '../logic/search';

interface FindBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  /** Changes whenever the find field should take focus (e.g. ⌘F again). */
  focusRequest: number;
  query: string;
  onQueryChange: (query: string) => void;
  replacement: string;
  onReplacementChange: (replacement: string) => void;
  options: SearchOptions;
  onOptionsChange: (options: SearchOptions) => void;
  /** 1-based number of the current match (0 when there are none). */
  current: number;
  total: number;
  truncated: boolean;
  onNext: () => void;
  onPrevious: () => void;
  onReplace: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
}

const number = new Intl.NumberFormat('en-US');

function OptionToggle({
  pressed,
  label,
  onToggle,
  children,
}: {
  pressed: boolean;
  label: string;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn(pressed && 'bg-accent/15 text-accent hover:bg-accent/20 hover:text-accent')}
      onClick={onToggle}
    >
      {children}
    </Button>
  );
}

/** Find & replace for the active note. Enter = next, Shift+Enter = previous, Esc closes. */
export function FindBar({
  inputRef,
  focusRequest,
  query,
  onQueryChange,
  replacement,
  onReplacementChange,
  options,
  onOptionsChange,
  current,
  total,
  truncated,
  onNext,
  onPrevious,
  onReplace,
  onReplaceAll,
  onClose,
}: FindBarProps) {
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [focusRequest, inputRef]);

  const count = `${number.format(total)}${truncated ? '+' : ''}`;
  const status =
    query === ''
      ? 'Type to search'
      : total === 0
        ? 'No matches'
        : `Match ${number.format(current)} of ${count}`;
  const inputClasses = cn('h-8 min-w-0 flex-1 px-2.5', fieldClasses({ mono: false }));

  return (
    <div
      role="search"
      aria-label="Find and replace"
      className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-2"
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        onClose();
      }}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          {...SENSITIVE_FIELD_PROPS}
          ref={inputRef}
          type="search"
          aria-label="Find"
          placeholder="Find"
          value={query}
          className={inputClasses}
          onChange={(event) => {
            onQueryChange(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            if (event.shiftKey) onPrevious();
            else onNext();
          }}
        />
        <div className="flex items-center gap-0.5">
          <OptionToggle
            label="Match case"
            pressed={options.caseSensitive}
            onToggle={() => {
              onOptionsChange({ ...options, caseSensitive: !options.caseSensitive });
            }}
          >
            <CaseSensitive aria-hidden="true" />
          </OptionToggle>
          <OptionToggle
            label="Whole word"
            pressed={options.wholeWord}
            onToggle={() => {
              onOptionsChange({ ...options, wholeWord: !options.wholeWord });
            }}
          >
            <WholeWord aria-hidden="true" />
          </OptionToggle>
          <span
            role="status"
            aria-live="polite"
            className={cn(
              'min-w-24 px-1.5 text-center font-mono text-xs tabular-nums',
              query !== '' && total === 0 ? 'text-danger' : 'text-fg-muted',
            )}
          >
            {status}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Previous match"
            title="Previous (Shift+Enter)"
            disabled={total === 0}
            onClick={onPrevious}
          >
            <ChevronUp aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Next match"
            title="Next (Enter)"
            disabled={total === 0}
            onClick={onNext}
          >
            <ChevronDown aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Close find bar"
            title="Close (Esc)"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          {...SENSITIVE_FIELD_PROPS}
          aria-label="Replace with"
          placeholder="Replace with"
          value={replacement}
          className={inputClasses}
          onChange={(event) => {
            onReplacementChange(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            onReplace();
          }}
        />
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={onReplace}>
            Replace
          </Button>
          <Button variant="outline" size="sm" onClick={onReplaceAll}>
            Replace all
          </Button>
        </div>
      </div>
    </div>
  );
}

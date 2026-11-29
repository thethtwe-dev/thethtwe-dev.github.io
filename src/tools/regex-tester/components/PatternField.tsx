import { useId } from 'react';

import { cn } from '@/utils/cn';

import { FLAG_DESCRIPTIONS, FLAGS, normalizeFlags, parseRegexLiteral } from '../logic/regex';

interface PatternFieldProps {
  pattern: string;
  flags: string;
  onPatternChange: (pattern: string) => void;
  onFlagsChange: (flags: string) => void;
  error: string | null;
}

/** `/pattern/flags` input with flag toggles. Pasting a full `/…/gi` literal splits it. */
export function PatternField({
  pattern,
  flags,
  onPatternChange,
  onFlagsChange,
  error,
}: PatternFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-sm font-medium text-fg">
          Pattern
        </label>
        <div
          className={cn(
            'flex h-10 items-center rounded-lg border bg-surface font-mono text-sm shadow-xs transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:border-border-strong',
            error ? 'border-danger' : 'border-border',
          )}
        >
          <span aria-hidden="true" className="pl-3 text-fg-subtle select-none">
            /
          </span>
          <input
            id={id}
            type="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="(?<user>\w+)@(?<domain>[\w.]+)"
            value={pattern}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? messageId : undefined}
            onChange={(event) => {
              const value = event.currentTarget.value;
              const literal = value.startsWith('/') ? parseRegexLiteral(value) : null;
              if (literal) {
                onPatternChange(literal.pattern);
                onFlagsChange(literal.flags);
              } else {
                onPatternChange(value);
              }
            }}
            className="h-full min-w-0 flex-1 bg-transparent px-1 text-fg outline-none placeholder:text-fg-subtle"
          />
          <span aria-hidden="true" className="pr-3 text-fg-subtle select-none">
            /<span className="text-accent">{flags}</span>
          </span>
        </div>
        {error && (
          <p id={messageId} role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
      </div>

      <div role="group" aria-label="Flags" className="flex flex-wrap gap-1.5">
        {FLAGS.map((flag) => {
          const active = flags.includes(flag);
          return (
            <button
              key={flag}
              type="button"
              aria-pressed={active}
              aria-label={`${flag}: ${FLAG_DESCRIPTIONS[flag]}`}
              title={FLAG_DESCRIPTIONS[flag]}
              onClick={() => {
                onFlagsChange(normalizeFlags(active ? flags.replace(flag, '') : flags + flag));
              }}
              className={cn(
                'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md border px-2.5 font-mono text-sm transition-colors',
                active
                  ? 'border-accent/50 bg-accent/10 text-fg'
                  : 'border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg',
              )}
            >
              {flag}
            </button>
          );
        })}
      </div>
    </div>
  );
}

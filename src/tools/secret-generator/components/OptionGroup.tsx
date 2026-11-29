import { type ReactNode, useId } from 'react';

import { cn } from '@/utils/cn';

export interface Option<T extends string | number> {
  value: T;
  label: ReactNode;
  description?: ReactNode;
}

interface OptionGroupProps<T extends string | number> {
  legend: ReactNode;
  options: readonly Option<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** `chips`: compact segmented buttons. `cards`: two-column cards with descriptions. */
  layout?: 'chips' | 'cards';
  /** Render chip labels in the monospace font (for literal values like separators). */
  mono?: boolean;
  className?: string;
}

/**
 * Single-choice control built on native radio inputs, so it gets radio-group semantics and
 * arrow-key navigation for free. The input is visually hidden; the styled span reflects it.
 */
export function OptionGroup<T extends string | number>({
  legend,
  options,
  value,
  onValueChange,
  layout = 'chips',
  mono = false,
  className,
}: OptionGroupProps<T>) {
  const name = useId();

  return (
    <fieldset className={cn('min-w-0', className)}>
      <legend className="text-sm font-medium text-fg">{legend}</legend>
      <div
        className={cn(
          'mt-2',
          layout === 'chips' ? 'flex flex-wrap gap-1.5' : 'grid grid-cols-2 gap-2',
        )}
      >
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label key={String(option.value)} className="relative cursor-pointer">
              <input
                type="radio"
                name={name}
                value={String(option.value)}
                checked={checked}
                onChange={() => {
                  onValueChange(option.value);
                }}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'block rounded-lg border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent',
                  checked
                    ? 'border-accent/50 bg-accent/10 text-fg'
                    : 'border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg',
                  layout === 'chips'
                    ? cn(
                        'inline-flex h-8 items-center px-3',
                        mono ? 'font-mono text-xs' : 'text-sm',
                      )
                    : 'h-full px-3 py-2.5',
                )}
              >
                {layout === 'cards' ? (
                  <>
                    <span className="block text-sm font-medium text-fg">{option.label}</span>
                    {option.description !== undefined && (
                      <span className="mt-0.5 block text-xs text-fg-muted">
                        {option.description}
                      </span>
                    )}
                  </>
                ) : (
                  option.label
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

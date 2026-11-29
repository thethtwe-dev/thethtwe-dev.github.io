import { type ComponentProps, type ReactNode, useId } from 'react';

import { cn } from '@/utils/cn';

import { fieldClasses, SENSITIVE_FIELD_PROPS } from './fieldStyles';

export interface TextAreaProps extends Omit<ComponentProps<'textarea'>, 'id' | 'children'> {
  label: ReactNode;
  /** Visually hide the label (it stays available to assistive tech). */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: string | null;
  /** Buttons shown on the label row (e.g. "Load sample", "Clear"). */
  actions?: ReactNode;
  mono?: boolean;
}

/** Labelled, resizable textarea. Spellcheck/autocorrect are off: inputs may be sensitive. */
export function TextArea({
  label,
  hideLabel = false,
  hint,
  error,
  actions,
  mono = true,
  className,
  rows = 6,
  ...props
}: TextAreaProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className={cn('text-sm font-medium text-fg', hideLabel && 'sr-only')}>
          {label}
        </label>
        {actions !== undefined && <div className="flex items-center gap-1.5">{actions}</div>}
      </div>
      <textarea
        {...SENSITIVE_FIELD_PROPS}
        {...props}
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          'min-h-24 resize-y px-3 py-2.5 leading-6',
          fieldClasses({ error: Boolean(error), mono }),
        )}
      />
      {message && (
        <p id={messageId} className={cn('text-xs', error ? 'text-danger' : 'text-fg-muted')}>
          {message}
        </p>
      )}
    </div>
  );
}

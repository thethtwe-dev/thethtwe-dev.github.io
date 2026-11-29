import { type ComponentProps, type ReactNode, useId } from 'react';

import { cn } from '@/utils/cn';

import { fieldClasses, SENSITIVE_FIELD_PROPS } from './fieldStyles';

export interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id' | 'children'> {
  label: ReactNode;
  hint?: ReactNode;
  /** Error message; replaces the hint and marks the field invalid. */
  error?: string | null;
  /** Use the monospace font (default) — set false for prose-like values. */
  mono?: boolean;
}

/** Labelled text input with hint / inline validation message. */
export function TextField({
  label,
  hint,
  error,
  mono = true,
  className,
  ...props
}: TextFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-fg">
        {label}
      </label>
      <input
        type="text"
        {...SENSITIVE_FIELD_PROPS}
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn('h-9 px-3', fieldClasses({ error: Boolean(error), mono }))}
      />
      {message && (
        <p id={messageId} className={cn('text-xs', error ? 'text-danger' : 'text-fg-muted')}>
          {message}
        </p>
      )}
    </div>
  );
}

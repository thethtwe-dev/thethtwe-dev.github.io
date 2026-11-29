import { Eye, EyeOff } from 'lucide-react';
import { type ComponentProps, type ReactNode, useId, useState } from 'react';

import { cn } from '@/utils/cn';

import { fieldClasses, SENSITIVE_FIELD_PROPS } from './fieldStyles';

export interface SecretFieldProps extends Omit<
  ComponentProps<'input'>,
  'id' | 'type' | 'children'
> {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  /** Controlled reveal state (optional — uncontrolled by default). */
  revealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
}

/**
 * Masked input for secrets with a show/hide toggle. Opts out of autofill, password managers
 * and spellcheck so the value never leaves the page.
 */
export function SecretField({
  label,
  hint,
  error,
  revealed: revealedProp,
  onRevealedChange,
  className,
  ...props
}: SecretFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;
  const [revealedState, setRevealedState] = useState(false);
  const revealed = revealedProp ?? revealedState;

  function toggle() {
    const next = !revealed;
    if (revealedProp === undefined) setRevealedState(next);
    onRevealedChange?.(next);
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-fg">
        {label}
      </label>
      <div className="relative">
        <input
          {...SENSITIVE_FIELD_PROPS}
          {...props}
          id={id}
          type={revealed ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn('h-9 pr-10 pl-3', fieldClasses({ error: Boolean(error) }))}
        />
        <button
          type="button"
          onClick={toggle}
          aria-pressed={revealed}
          aria-label={revealed ? 'Hide value' : 'Show value'}
          title={revealed ? 'Hide' : 'Show'}
          className="absolute inset-y-0 right-0 grid w-9 cursor-pointer place-items-center rounded-r-lg text-fg-subtle transition-colors hover:text-fg"
        >
          {revealed ? (
            <EyeOff aria-hidden="true" className="size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>
      {message && (
        <p id={messageId} className={cn('text-xs', error ? 'text-danger' : 'text-fg-muted')}>
          {message}
        </p>
      )}
    </div>
  );
}

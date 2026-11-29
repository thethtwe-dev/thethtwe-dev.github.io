import { type ComponentProps, type ReactNode, useId } from 'react';

import { cn } from '@/utils/cn';

export interface ToggleProps extends Omit<
  ComponentProps<'button'>,
  'onChange' | 'role' | 'type' | 'children'
> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
}

/** Accessible on/off switch (`role="switch"`) with a clickable label and optional description. */
export function Toggle({
  checked,
  onCheckedChange,
  label,
  description,
  id,
  className,
  disabled,
  ...props
}: ToggleProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const descriptionId = `${switchId}-description`;

  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <label
          htmlFor={switchId}
          className={cn(
            'text-sm font-medium text-fg',
            disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          )}
        >
          {label}
        </label>
        {description !== undefined && (
          <p id={descriptionId} className="mt-0.5 text-xs text-fg-muted">
            {description}
          </p>
        )}
      </div>
      <button
        {...props}
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description !== undefined ? descriptionId : undefined}
        disabled={disabled}
        data-state={checked ? 'on' : 'off'}
        onClick={() => {
          onCheckedChange(!checked);
        }}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'border-accent bg-accent' : 'border-border-strong bg-surface-muted',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'size-3.5 rounded-full shadow-sm transition-transform',
            checked ? 'translate-x-[17px] bg-accent-fg' : 'translate-x-0.5 bg-fg-muted',
          )}
        />
      </button>
    </div>
  );
}

import { type ComponentProps, type ReactNode, useId } from 'react';

import { CopyButton } from '@/components/ui/CopyButton';
import { fieldClasses } from '@/components/ui/fieldStyles';
import { cn } from '@/utils/cn';

interface SelectFieldProps extends Omit<ComponentProps<'select'>, 'id' | 'children'> {
  label: ReactNode;
  options: readonly { value: string; label: string }[];
}

/** Labelled native `<select>` styled like the other fields. */
export function SelectField({ label, options, className, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-fg">
        {label}
      </label>
      <select
        id={id}
        className={cn('h-9 cursor-pointer px-2', fieldClasses({ mono: false }))}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface ResultRowProps {
  label: ReactNode;
  /** Burmese name shown under the label. */
  myanmar?: string;
  value: string;
  copyValue: string;
  copyLabel: string;
  highlighted?: boolean;
}

/** One `<dt>/<dd>` pair in a results list, with a copy button for the plain value. */
export function ResultRow({
  label,
  myanmar,
  value,
  copyValue,
  copyLabel,
  highlighted = false,
}: ResultRowProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-md px-2 py-1.5',
        highlighted && 'bg-accent/10',
      )}
    >
      <dt className="min-w-0 text-sm text-fg">
        {label}
        {myanmar !== undefined && (
          <span lang="my" className="ml-2 text-xs text-fg-muted">
            {myanmar}
          </span>
        )}
      </dt>
      <dd className="flex min-w-0 items-center gap-1">
        <span className="font-mono text-sm break-all text-fg tabular-nums">{value}</span>
        <CopyButton
          iconOnly
          size="icon-sm"
          variant="ghost"
          label={copyLabel}
          value={copyValue}
          disabled={copyValue === ''}
        />
      </dd>
    </div>
  );
}

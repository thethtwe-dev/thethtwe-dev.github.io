import { type ComponentProps, type ReactNode, useId } from 'react';

import { cn } from '@/utils/cn';

import { fieldClasses } from './fieldStyles';

export interface SelectFieldProps extends Omit<ComponentProps<'select'>, 'id' | 'children'> {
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

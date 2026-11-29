import { type ComponentProps, type CSSProperties, type ReactNode, useId } from 'react';

import { cn } from '@/utils/cn';

export interface SliderProps extends Omit<
  ComponentProps<'input'>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'children'
> {
  value: number;
  onValueChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  label: ReactNode;
  /** Formats the value readout and `aria-valuetext`. */
  formatValue?: (value: number) => string;
}

/** Labelled range slider with a monospace value readout. Built on native `<input type="range">`. */
export function Slider({
  value,
  onValueChange,
  min,
  max,
  step = 1,
  label,
  formatValue = String,
  id,
  className,
  ...props
}: SliderProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const fillPercent =
    max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;
  const formatted = formatValue(value);

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={inputId} className="text-sm font-medium text-fg">
          {label}
        </label>
        <output htmlFor={inputId} className="font-mono text-sm text-fg tabular-nums">
          {formatted}
        </output>
      </div>
      <input
        {...props}
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={formatted}
        onChange={(event) => {
          onValueChange(event.currentTarget.valueAsNumber);
        }}
        style={{ '--range-fill': `${fillPercent}%` } as CSSProperties}
        className="range"
      />
    </div>
  );
}

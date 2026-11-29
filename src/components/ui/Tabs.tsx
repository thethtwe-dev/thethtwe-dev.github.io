import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from 'react';

import { cn } from '@/utils/cn';

export interface TabItem<T extends string = string> {
  value: T;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export interface TabsProps<T extends string> {
  items: readonly TabItem<T>[];
  /** Accessible name for the tab list. */
  label: string;
  /** Controlled value. */
  value?: T;
  /** Initial value when uncontrolled (defaults to the first item). */
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  /** On small screens, stretch the tab list to full width with equal-width tabs. */
  fullWidth?: boolean;
  /** Rendered beside the tab list (e.g. a keyboard hint). */
  aside?: ReactNode;
  className?: string;
}

/**
 * WAI-ARIA tabs with automatic activation and roving focus
 * (←/→ to move, Home/End to jump). Works controlled or uncontrolled.
 * Inactive panels stay mounted but `hidden`, so their state survives tab switches.
 */
export function Tabs<T extends string>({
  items,
  label,
  value,
  defaultValue,
  onValueChange,
  fullWidth = false,
  aside,
  className,
}: TabsProps<T>) {
  const baseId = useId();
  const [uncontrolledValue, setUncontrolledValue] = useState<T | undefined>(
    defaultValue ?? items[0]?.value,
  );
  const selectedValue = value ?? uncontrolledValue;
  const tabRefs = useRef(new Map<T, HTMLButtonElement>());

  const tabId = (itemValue: T) => `${baseId}-tab-${itemValue}`;
  const panelId = (itemValue: T) => `${baseId}-panel-${itemValue}`;

  function select(next: T) {
    if (value === undefined) setUncontrolledValue(next);
    onValueChange?.(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const enabled = items.filter((item) => !item.disabled);
    if (enabled.length === 0) return;
    const current = enabled.findIndex((item) => item.value === selectedValue);

    let nextIndex: number;
    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (current + 1) % enabled.length;
        break;
      case 'ArrowLeft':
        nextIndex = (current - 1 + enabled.length) % enabled.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = enabled.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const next = enabled[nextIndex];
    if (!next) return;
    select(next.value);
    tabRefs.current.get(next.value)?.focus();
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div
          role="tablist"
          aria-label={label}
          onKeyDown={handleKeyDown}
          className={cn(
            'max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-border bg-surface-muted p-1',
            fullWidth ? 'flex w-full sm:inline-flex sm:w-auto' : 'inline-flex',
          )}
        >
          {items.map((item) => {
            const isSelected = item.value === selectedValue;
            return (
              <button
                key={item.value}
                ref={(element) => {
                  if (element) tabRefs.current.set(item.value, element);
                  else tabRefs.current.delete(item.value);
                }}
                type="button"
                role="tab"
                id={tabId(item.value)}
                aria-selected={isSelected}
                aria-controls={panelId(item.value)}
                tabIndex={isSelected ? 0 : -1}
                disabled={item.disabled}
                onClick={() => {
                  select(item.value);
                }}
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center justify-center gap-2 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                  fullWidth && 'flex-1 px-2 sm:flex-none sm:px-3',
                  isSelected
                    ? 'bg-surface text-fg shadow-sm ring-1 ring-border'
                    : 'text-fg-muted hover:text-fg',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {aside}
      </div>

      {items.map((item) => (
        <div
          key={item.value}
          role="tabpanel"
          id={panelId(item.value)}
          aria-labelledby={tabId(item.value)}
          hidden={item.value !== selectedValue}
          tabIndex={0}
          className="mt-4"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}

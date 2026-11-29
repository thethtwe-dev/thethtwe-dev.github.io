import { ArrowLeftRight } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextArea } from '@/components/ui/TextArea';

import { count, formatStats } from './format';
import { DIRECTION_OPTIONS, type Direction, MAX_DISPLAY_CHARS } from './options';

interface DirectionBarProps {
  direction: Direction;
  onDirectionChange: (direction: Direction) => void;
  onSwap: () => void;
  canSwap: boolean;
  children?: ReactNode;
}

/** Encode/Decode switch, Swap, and the tab's other options. */
export function DirectionBar({
  direction,
  onDirectionChange,
  onSwap,
  canSwap,
  children,
}: DirectionBarProps) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
      <OptionGroup<Direction>
        legend="Direction"
        options={DIRECTION_OPTIONS}
        value={direction}
        onValueChange={onDirectionChange}
      />
      {children}
      <Button size="sm" variant="outline" className="ml-auto" disabled={!canSwap} onClick={onSwap}>
        <ArrowLeftRight aria-hidden="true" />
        Swap
      </Button>
    </div>
  );
}

interface OutputAreaProps {
  label: string;
  value: string;
  error: string | null;
  placeholder: string;
  hint?: ReactNode;
  actions?: ReactNode;
}

/**
 * Read-only output with copy. Very long output (e.g. a 20 MiB file as Base64) shows the first
 * MAX_DISPLAY_CHARS characters; Copy and Download always use the whole value.
 */
export function OutputArea({ label, value, error, placeholder, hint, actions }: OutputAreaProps) {
  const truncated = value.length > MAX_DISPLAY_CHARS;
  return (
    <TextArea
      label={label}
      rows={8}
      readOnly
      placeholder={placeholder}
      value={truncated ? `${value.slice(0, MAX_DISPLAY_CHARS)}…` : value}
      error={error}
      hint={
        truncated
          ? `Showing the first ${count(MAX_DISPLAY_CHARS)} of ${count(value.length)} characters. Copy and Download include everything.`
          : (hint ?? (value === '' ? undefined : formatStats(value)))
      }
      actions={
        <div className="flex flex-wrap items-center gap-1">
          {actions}
          <CopyButton size="sm" variant="ghost" value={value} disabled={value === ''} />
        </div>
      }
    />
  );
}

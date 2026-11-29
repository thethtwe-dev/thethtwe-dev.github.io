import type { ComponentProps } from 'react';

import { cn } from '@/utils/cn';

export type BadgeVariant = 'neutral' | 'accent' | 'outline' | 'warning' | 'danger';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'border-transparent bg-surface-muted text-fg-muted',
  accent: 'border-accent/25 bg-accent/10 text-accent',
  outline: 'border-border text-fg-muted',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  danger: 'border-danger/30 bg-danger/10 text-danger',
};

export interface BadgeProps extends ComponentProps<'span'> {
  variant?: BadgeVariant;
}

export function Badge({ variant = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}

import { CircleCheck, Info, type LucideIcon, OctagonAlert, TriangleAlert } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/utils/cn';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

const VARIANTS: Readonly<Record<AlertVariant, { box: string; icon: string; Icon: LucideIcon }>> = {
  info: { box: 'border-border bg-surface-muted/60', icon: 'text-fg-muted', Icon: Info },
  success: { box: 'border-accent/30 bg-accent/10', icon: 'text-accent', Icon: CircleCheck },
  warning: { box: 'border-warning/30 bg-warning/10', icon: 'text-warning', Icon: TriangleAlert },
  danger: { box: 'border-danger/30 bg-danger/10', icon: 'text-danger', Icon: OctagonAlert },
};

export interface AlertProps extends Omit<ComponentProps<'div'>, 'title'> {
  variant?: AlertVariant;
  title?: ReactNode;
}

/**
 * Inline callout. Pass `role="alert"` for errors that appear in response to input, or
 * `role="status"` for non-urgent updates; static notices need no role.
 */
export function Alert({ variant = 'info', title, children, className, ...props }: AlertProps) {
  const { box, icon, Icon } = VARIANTS[variant];
  return (
    <div
      className={cn('flex gap-3 rounded-lg border px-4 py-3 text-sm', box, className)}
      {...props}
    >
      <Icon aria-hidden="true" className={cn('mt-0.5 size-4 shrink-0', icon)} />
      <div className="flex min-w-0 flex-col gap-1">
        {title !== undefined && <p className="font-medium text-fg">{title}</p>}
        {children !== undefined && <div className="text-pretty text-fg-muted">{children}</div>}
      </div>
    </div>
  );
}

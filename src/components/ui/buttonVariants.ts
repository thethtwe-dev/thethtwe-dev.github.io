import { cn } from '@/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

const BASE_CLASSES =
  'inline-flex shrink-0 cursor-pointer items-center justify-center font-medium whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg shadow-sm hover:bg-accent/90',
  secondary: 'bg-surface-muted text-fg hover:bg-border',
  outline:
    'border border-border bg-surface text-fg hover:border-border-strong hover:bg-surface-muted',
  ghost: 'text-fg-muted hover:bg-surface-muted hover:text-fg',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-md px-3 text-xs [&_svg]:size-3.5',
  md: 'h-9 gap-2 rounded-lg px-4 text-sm [&_svg]:size-4',
  lg: 'h-11 gap-2 rounded-lg px-5 text-base [&_svg]:size-4',
  icon: 'size-9 rounded-lg [&_svg]:size-4',
  'icon-sm': 'size-8 rounded-md [&_svg]:size-3.5',
};

export interface ButtonVariantOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

/**
 * Button class names, also usable on links (`<Link className={buttonVariants({...})}>`)
 * so navigation stays semantic while looking like a button.
 */
export function buttonVariants({
  variant = 'secondary',
  size = 'md',
  className,
}: ButtonVariantOptions = {}): string {
  return cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className);
}

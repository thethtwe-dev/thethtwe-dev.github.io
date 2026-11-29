import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Compose class names: conditional values via `clsx`, then resolve conflicting
 * Tailwind utilities via `tailwind-merge` (last one wins).
 *
 * @example cn('px-2 text-sm', isActive && 'text-accent', className)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

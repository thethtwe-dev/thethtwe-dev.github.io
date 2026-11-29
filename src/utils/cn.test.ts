import { describe, expect, it } from 'vitest';

import { cn } from './cn';

describe('cn', () => {
  it('joins class names and drops falsy values', () => {
    expect(cn('px-2', false, undefined, null, '', 'text-sm')).toBe('px-2 text-sm');
  });

  it('supports object and array syntax', () => {
    expect(cn(['font-mono', { 'text-accent': true, 'text-fg': false }])).toBe(
      'font-mono text-accent',
    );
  });

  it('lets later Tailwind utilities override conflicting earlier ones', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });

  it('resolves conflicts between custom semantic colour tokens', () => {
    expect(cn('bg-surface text-fg-muted', 'bg-canvas text-accent')).toBe('bg-canvas text-accent');
  });
});

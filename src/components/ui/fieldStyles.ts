import { cn } from '@/utils/cn';

/** Shared look for text inputs and textareas (TextField, SecretField, TextArea). */
export function fieldClasses({ error = false, mono = true } = {}): string {
  return cn(
    'w-full rounded-lg border bg-surface text-sm text-fg shadow-xs transition-colors placeholder:text-fg-subtle hover:border-border-strong focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-60',
    mono ? 'font-mono' : 'font-sans',
    error ? 'border-danger' : 'border-border',
  );
}

/**
 * Attributes for any field that may hold sensitive data: no browser spellcheck (which can send
 * text to a cloud service), no autocorrect/capitalisation, no autofill, and opt-outs for common
 * password managers.
 */
export const SENSITIVE_FIELD_PROPS = {
  autoComplete: 'off',
  autoCorrect: 'off',
  autoCapitalize: 'off',
  spellCheck: false,
  'data-1p-ignore': true,
  'data-lpignore': 'true',
  'data-bwignore': true,
  'data-form-type': 'other',
} as const;

import { Check, Copy, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { copyToClipboard } from '@/utils/clipboard';

import { Button, type ButtonProps } from './Button';

type CopyState = 'idle' | 'copied' | 'error';

export interface CopyButtonProps extends Omit<ButtonProps, 'onClick' | 'children' | 'value'> {
  /** Text to copy, or a function evaluated at click time (useful for large/derived values). */
  value: string | (() => string);
  /** Visible label (also the accessible name when `iconOnly`). */
  label?: string;
  copiedLabel?: string;
  /** Render only the icon; the label becomes the accessible name. */
  iconOnly?: boolean;
  /** How long the "copied" feedback stays visible, in ms. */
  feedbackDuration?: number;
  onCopyResult?: (success: boolean) => void;
}

/** Copies a value to the clipboard and shows transient "Copied" feedback (announced to screen readers). */
export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  iconOnly = false,
  feedbackDuration = 2000,
  onCopyResult,
  variant = 'outline',
  size,
  disabled,
  ...props
}: CopyButtonProps) {
  const [state, setState] = useState<CopyState>('idle');
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(resetTimer.current);
    },
    [],
  );

  async function handleCopy() {
    const text = typeof value === 'function' ? value() : value;
    const success = await copyToClipboard(text);
    setState(success ? 'copied' : 'error');
    onCopyResult?.(success);
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => {
      setState('idle');
    }, feedbackDuration);
  }

  const currentLabel = state === 'copied' ? copiedLabel : state === 'error' ? 'Copy failed' : label;
  const Icon = state === 'copied' ? Check : state === 'error' ? X : Copy;

  return (
    <>
      <Button
        variant={variant}
        size={size ?? (iconOnly ? 'icon-sm' : 'sm')}
        disabled={disabled ?? value === ''}
        aria-label={iconOnly ? currentLabel : undefined}
        title={iconOnly ? currentLabel : undefined}
        data-state={state}
        onClick={() => void handleCopy()}
        {...props}
      >
        <Icon
          aria-hidden="true"
          className={
            state === 'copied' ? 'text-accent' : state === 'error' ? 'text-danger' : undefined
          }
        />
        {!iconOnly && <span>{currentLabel}</span>}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {state === 'copied' ? 'Copied to clipboard' : state === 'error' ? 'Copy failed' : ''}
      </span>
    </>
  );
}

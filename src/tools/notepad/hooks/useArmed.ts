import { useEffect, useRef, useState } from 'react';

/** How long a destructive button waits for its confirming second click. */
export const CONFIRM_WINDOW_MS = 4000;

/**
 * Two-click confirmation without a blocking dialog: the first click arms (`armedKey` is set and
 * the button changes its label), a second click within CONFIRM_WINDOW_MS confirms. `key`
 * distinguishes several buttons sharing one hook (e.g. each tab's close button).
 */
export function useArmed(): {
  armedKey: string | null;
  /** True if `key` was armed (so the action should run now); otherwise arms it. */
  confirm: (key: string) => boolean;
  disarm: () => void;
} {
  const [armedKey, setArmedKey] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );

  function disarm() {
    window.clearTimeout(timer.current);
    setArmedKey(null);
  }

  function confirm(key: string): boolean {
    window.clearTimeout(timer.current);
    if (armedKey === key) {
      setArmedKey(null);
      return true;
    }
    setArmedKey(key);
    timer.current = window.setTimeout(() => {
      setArmedKey(null);
    }, CONFIRM_WINDOW_MS);
    return false;
  }

  return { armedKey, confirm, disarm };
}

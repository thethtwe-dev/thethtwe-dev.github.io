import { useEffect, useEffectEvent } from 'react';

import { isTextEntryTarget } from '@/utils/dom';

/**
 * Call `onRegenerate` when `R` is pressed — unless focus is in a text field, a modifier is
 * held (so ⌘R / Ctrl+R still reload) or the key is auto-repeating.
 */
export function useRegenerateShortcut(enabled: boolean, onRegenerate: () => void): void {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'r' && event.key !== 'R') return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || event.defaultPrevented) {
      return;
    }
    if (isTextEntryTarget(event.target)) return;
    event.preventDefault();
    onRegenerate();
  });

  useEffect(() => {
    if (!enabled) return;
    const listener = (event: KeyboardEvent) => {
      handleKeyDown(event);
    };
    window.addEventListener('keydown', listener);
    return () => {
      window.removeEventListener('keydown', listener);
    };
  }, [enabled]);
}

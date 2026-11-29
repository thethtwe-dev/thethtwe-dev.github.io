import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { saveNotes, type StorageLike, type WriteResult } from '../logic/storage';
import type { NotesState } from '../logic/tabs';

/** Quiet period after the last edit before notes are written. */
export const SAVE_DELAY_MS = 400;

/**
 * Debounced auto-save of the workspace to localStorage while `enabled`. A pending save is
 * flushed when the page is hidden or closed and when the notepad unmounts, so a quick reload
 * never loses the last keystrokes. Returns the result of the latest write (null before any).
 */
export function useAutoSave(
  notes: NotesState,
  enabled: boolean,
  storage: StorageLike | null,
): WriteResult | null {
  const [result, setResult] = useState<WriteResult | null>(null);
  const pending = useRef<NotesState | null>(null);

  const flush = useEffectEvent(() => {
    const snapshot = pending.current;
    if (!snapshot) return;
    pending.current = null;
    setResult(saveNotes(storage, snapshot));
  });

  useEffect(() => {
    if (!enabled) {
      pending.current = null;
      return;
    }
    pending.current = notes;
    const timer = window.setTimeout(() => {
      flush();
    }, SAVE_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [notes, enabled]);

  useEffect(() => {
    const onPageHide = () => {
      flush();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flush();
    };
  }, []);

  return result;
}

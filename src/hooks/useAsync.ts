import { useEffect, useEffectEvent, useState } from 'react';

export type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'pending'; /** Last settled value for a previous key, if any. */ stale?: T }
  | { status: 'success'; value: T }
  | { status: 'error'; error: unknown };

type Settled<T> = { key: string; ok: true; value: T } | { key: string; ok: false; error: unknown };

/**
 * Run an async computation (e.g. `crypto.subtle`, a Web Worker) whenever `key` changes, and
 * expose its result.
 *
 * `key` must uniquely identify the inputs `run` reads; pass `null` to stay idle. Results for
 * superseded keys are discarded, so out-of-order resolutions can never show a stale answer
 * as current, and the `AbortSignal` passed to `run` fires when the key changes or the
 * component unmounts (use it to cancel workers or timers). No state is set synchronously
 * inside the effect.
 */
export function useAsync<T>(
  key: string | null,
  run: (signal: AbortSignal) => Promise<T>,
): AsyncState<T> {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const execute = useEffectEvent(run);

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    const controller = new AbortController();
    execute(controller.signal).then(
      (value) => {
        if (!cancelled) setSettled({ key, ok: true, value });
      },
      (error: unknown) => {
        if (!cancelled) setSettled({ key, ok: false, error });
      },
    );
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [key]);

  if (key === null) return { status: 'idle' };
  if (settled?.key !== key) {
    return settled?.ok ? { status: 'pending', stale: settled.value } : { status: 'pending' };
  }
  return settled.ok
    ? { status: 'success', value: settled.value }
    : { status: 'error', error: settled.error };
}

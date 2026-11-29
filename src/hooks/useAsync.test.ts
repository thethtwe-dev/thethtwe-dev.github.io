import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useAsync } from './useAsync';

/** Let pending promise callbacks (and the state updates they trigger) run. */
const flushPromises = () => act(() => Promise.resolve());

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useAsync', () => {
  it('aborts the previous run when the key changes and on unmount', () => {
    const signals: AbortSignal[] = [];
    const { rerender, unmount } = renderHook(
      ({ key }) =>
        useAsync(key, (signal) => {
          signals.push(signal);
          return new Promise<never>(() => undefined);
        }),
      { initialProps: { key: 'a' } },
    );
    rerender({ key: 'b' });
    expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
    unmount();
    expect(signals[1]?.aborted).toBe(true);
  });

  it('is idle for a null key', () => {
    const { result } = renderHook(() => useAsync(null, () => Promise.resolve(1)));
    expect(result.current).toEqual({ status: 'idle' });
  });

  it('goes pending → success for a key', async () => {
    const { result } = renderHook(() => useAsync('a', () => Promise.resolve(42)));
    expect(result.current.status).toBe('pending');
    await flushPromises();
    expect(result.current).toEqual({ status: 'success', value: 42 });
  });

  it('reports rejections as errors', async () => {
    const failure = new Error('nope');
    const { result } = renderHook(() => useAsync('a', () => Promise.reject(failure)));
    await flushPromises();
    expect(result.current).toEqual({ status: 'error', error: failure });
  });

  it('ignores a slow result for a superseded key and exposes the stale value while pending', async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const runs: Record<string, Promise<string>> = {
      first: Promise.resolve('first value'),
      slow: slow.promise,
      fast: fast.promise,
    };
    const { result, rerender } = renderHook(
      ({ key }) => useAsync(key, () => runs[key] ?? Promise.resolve('')),
      {
        initialProps: { key: 'first' },
      },
    );
    await flushPromises();

    rerender({ key: 'slow' });
    rerender({ key: 'fast' });
    expect(result.current).toEqual({ status: 'pending', stale: 'first value' });

    await act(async () => {
      fast.resolve('fast value');
      await fast.promise;
    });
    expect(result.current).toEqual({ status: 'success', value: 'fast value' });

    await act(async () => {
      slow.resolve('slow value');
      await slow.promise;
    });
    expect(result.current).toEqual({ status: 'success', value: 'fast value' });
  });
});

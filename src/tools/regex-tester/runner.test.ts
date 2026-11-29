import { afterEach, describe, expect, it, vi } from 'vitest';

import { runRegex, type RunRequest, type RunResponse } from './logic/regex';
import { REGEX_TIMEOUT_MS, runRegexInWorker, type WorkerLike } from './runner';

type Behavior = (worker: FakeWorker, request: RunRequest) => void;

class FakeWorker implements WorkerLike {
  onmessage: ((event: MessageEvent<RunResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminated = false;
  private readonly behavior: Behavior;

  constructor(behavior: Behavior) {
    this.behavior = behavior;
  }

  postMessage(request: RunRequest) {
    this.behavior(this, request);
  }

  terminate() {
    this.terminated = true;
  }
}

const request: RunRequest = { pattern: 'a+', flags: 'g', input: 'caaab', replacement: null };

afterEach(() => {
  vi.useRealTimers();
});

describe('runRegexInWorker', () => {
  it('resolves with the worker result and terminates the worker', async () => {
    let worker: FakeWorker | undefined;
    const outcome = await runRegexInWorker(request, {
      createWorker: () =>
        (worker = new FakeWorker((self, data) => {
          queueMicrotask(() =>
            self.onmessage?.(new MessageEvent('message', { data: runRegex(data) })),
          );
        })),
    });
    expect(outcome.status).toBe('done');
    expect(outcome.status === 'done' && outcome.response).toMatchObject({ ok: true });
    expect(worker?.terminated).toBe(true);
  });

  it('times out and terminates a worker that never answers (catastrophic backtracking)', async () => {
    vi.useFakeTimers();
    let worker: FakeWorker | undefined;
    const pending = runRegexInWorker(request, {
      createWorker: () => (worker = new FakeWorker(() => undefined)),
    });
    vi.advanceTimersByTime(REGEX_TIMEOUT_MS);
    await expect(pending).resolves.toEqual({ status: 'timeout', timeoutMs: REGEX_TIMEOUT_MS });
    expect(worker?.terminated).toBe(true);
  });

  it('rejects with AbortError and terminates the worker when aborted', async () => {
    const controller = new AbortController();
    let worker: FakeWorker | undefined;
    const pending = runRegexInWorker(request, {
      signal: controller.signal,
      createWorker: () => (worker = new FakeWorker(() => undefined)),
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(worker?.terminated).toBe(true);
  });

  it('reports worker errors', async () => {
    const outcome = await runRegexInWorker(request, {
      createWorker: () =>
        new FakeWorker((self) => {
          queueMicrotask(() => self.onerror?.(new ErrorEvent('error', { message: 'boom' })));
        }),
    });
    expect(outcome).toEqual({ status: 'error', message: 'boom' });
  });

  it('does not start a worker for an already-aborted signal', async () => {
    const controller = new AbortController();
    controller.abort();
    const createWorker = vi.fn(() => new FakeWorker(() => undefined));
    await expect(
      runRegexInWorker(request, { signal: controller.signal, createWorker }),
    ).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(createWorker).not.toHaveBeenCalled();
  });
});

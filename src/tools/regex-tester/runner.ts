import type { RunRequest, RunResponse } from './logic/regex';

/** Anything that hangs longer than this is treated as catastrophic backtracking. */
export const REGEX_TIMEOUT_MS = 500;

/** The subset of `Worker` the runner uses (lets tests inject a fake). */
export interface WorkerLike {
  onmessage: ((event: MessageEvent<RunResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage: (request: RunRequest) => void;
  terminate: () => void;
}

export type WorkerOutcome =
  | { status: 'done'; response: RunResponse; durationMs: number }
  | { status: 'timeout'; timeoutMs: number }
  | { status: 'error'; message: string };

function createRegexWorker(): WorkerLike {
  return new Worker(new URL('./regex.worker.ts', import.meta.url), {
    type: 'module',
    name: 'regex-tester',
  });
}

interface RunOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  createWorker?: () => WorkerLike;
}

/**
 * Run a regex request in a fresh worker. Resolves with the result, or with `timeout` after
 * `timeoutMs` — the worker is terminated, so a runaway pattern can't freeze the page. Rejects
 * with an `AbortError` (and terminates the worker) when `signal` aborts.
 */
export function runRegexInWorker(
  request: RunRequest,
  { signal, timeoutMs = REGEX_TIMEOUT_MS, createWorker = createRegexWorker }: RunOptions = {},
): Promise<WorkerOutcome> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const worker = createWorker();
    const started = performance.now();
    let settled = false;

    const finish = () => {
      settled = true;
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      worker.terminate();
    };
    const onAbort = () => {
      if (settled) return;
      finish();
      reject(new DOMException('Aborted', 'AbortError'));
    };
    const timer = window.setTimeout(() => {
      if (settled) return;
      finish();
      resolve({ status: 'timeout', timeoutMs });
    }, timeoutMs);

    worker.onmessage = (event) => {
      if (settled) return;
      finish();
      resolve({ status: 'done', response: event.data, durationMs: performance.now() - started });
    };
    worker.onerror = (event) => {
      event.preventDefault();
      if (settled) return;
      finish();
      resolve({ status: 'error', message: event.message || 'The regex worker failed to run.' });
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    worker.postMessage(request);
  });
}

/** Resolve after `ms`, or reject with an AbortError as soon as `signal` aborts (debouncing). */
export function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

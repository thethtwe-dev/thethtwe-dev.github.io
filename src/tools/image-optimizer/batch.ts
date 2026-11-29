import type { OptimizedImage } from './codec';
import { createLimiter } from './logic/limit';
import { DEFAULT_SETTINGS, type OptimizeSettings, outputFileName } from './logic/output';
import { type Rejected, validateImageFiles } from './logic/validate';

/**
 * External store for the image batch (read with `useSyncExternalStore`). It owns every side
 * effect of the batch so React components stay thin:
 * - processing is queued (at most `concurrency` decodes at once) and re-run when settings change,
 *   debounced so dragging the quality slider doesn't re-encode on every step;
 * - superseded jobs are aborted and their results discarded;
 * - every `blob:` URL it creates is revoked when replaced, removed, cleared or disposed.
 */

export interface ItemResult extends OptimizedImage {
  url: string;
  fileName: string;
}

export interface BatchItem {
  readonly id: string;
  readonly file: File;
  readonly originalUrl: string;
  /** `processing` while a result for the current settings is pending (`result` may be stale). */
  readonly status: 'processing' | 'done' | 'error';
  readonly result: ItemResult | null;
  readonly error: string | null;
}

export interface BatchSnapshot {
  readonly items: readonly BatchItem[];
  readonly settings: OptimizeSettings;
}

export interface BatchDeps {
  optimize: (
    file: File,
    settings: OptimizeSettings,
    signal: AbortSignal,
  ) => Promise<OptimizedImage>;
  createUrl: (blob: Blob) => string;
  revokeUrl: (url: string) => void;
  createId: () => string;
  concurrency?: number;
  debounceMs?: number;
}

export interface ImageBatch {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => BatchSnapshot;
  /** Adds valid files and starts processing them; returns the files that were rejected. */
  add: (files: readonly File[]) => Rejected[];
  remove: (id: string) => void;
  clear: () => void;
  setSettings: (settings: OptimizeSettings) => void;
  /** Aborts all work and revokes all URLs. The batch stays usable (StrictMode remounts). */
  dispose: () => void;
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message !== ''
    ? error.message
    : 'This image could not be optimized.';
}

export function createImageBatch(deps: BatchDeps, initialSettings = DEFAULT_SETTINGS): ImageBatch {
  const run = createLimiter(deps.concurrency ?? 2);
  const debounceMs = deps.debounceMs ?? 200;
  const listeners = new Set<() => void>();
  /** Settings key of the in-flight job per item. */
  const jobs = new Map<string, { key: string; controller: AbortController }>();
  /** Settings key the item's current result (or error) belongs to. */
  const settled = new Map<string, string>();
  let settings = initialSettings;
  let items: BatchItem[] = [];
  let snapshot: BatchSnapshot = { items, settings };
  let timer: ReturnType<typeof setTimeout> | undefined;

  const keyOf = (value: OptimizeSettings) => JSON.stringify(value);

  function emit() {
    snapshot = { items, settings };
    for (const listener of listeners) listener();
  }

  function patch(id: string, update: (item: BatchItem) => BatchItem) {
    items = items.map((item) => (item.id === id ? update(item) : item));
    emit();
  }

  function revokeItem(item: BatchItem) {
    deps.revokeUrl(item.originalUrl);
    if (item.result) deps.revokeUrl(item.result.url);
  }

  function cancel(id: string) {
    jobs.get(id)?.controller.abort();
    jobs.delete(id);
  }

  function settle(id: string, key: string, next: Pick<BatchItem, 'status' | 'result' | 'error'>) {
    const job = jobs.get(id);
    if (job?.key !== key) return;
    jobs.delete(id);
    settled.set(id, key);
    patch(id, (item) => {
      if (item.result && item.result.url !== next.result?.url) deps.revokeUrl(item.result.url);
      return { ...item, ...next };
    });
  }

  /** Status an item should show for the given settings key. */
  function statusFor(item: BatchItem, key: string): BatchItem['status'] {
    if (settled.get(item.id) !== key) return 'processing';
    return item.error === null ? 'done' : 'error';
  }

  function syncStatuses(key: string) {
    const next = items.map((item) => {
      const status = statusFor(item, key);
      return status === item.status ? item : { ...item, status };
    });
    if (next.some((item, index) => item !== items[index])) {
      items = next;
      emit();
    }
  }

  function startJob(item: BatchItem, key: string, current: OptimizeSettings) {
    const controller = new AbortController();
    jobs.set(item.id, { key, controller });
    // A function, not a property read, so the check isn't narrowed away across awaits.
    const cancelled = () => controller.signal.aborted;
    void run(async () => {
      if (cancelled()) return;
      try {
        const output = await deps.optimize(item.file, current, controller.signal);
        if (cancelled()) return;
        const result: ItemResult = {
          ...output,
          url: deps.createUrl(output.blob),
          fileName: outputFileName(item.file.name, output.format),
        };
        settle(item.id, key, { status: 'done', result, error: null });
      } catch (error) {
        if (cancelled()) return;
        settle(item.id, key, { status: 'error', result: null, error: errorMessage(error) });
      }
    });
  }

  /**
   * Bring every item in line with the current settings: cancel jobs for other settings, and
   * start one for each item that has neither a result nor a job for these settings.
   */
  function processAll() {
    const key = keyOf(settings);
    for (const item of items) {
      const job = jobs.get(item.id);
      if (job && job.key !== key) cancel(item.id);
      if (settled.get(item.id) !== key && jobs.get(item.id) === undefined) {
        startJob(item, key, settings);
      }
    }
    syncStatuses(key);
  }

  function resetAll() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    for (const id of jobs.keys()) cancel(id);
    for (const item of items) revokeItem(item);
    settled.clear();
    items = [];
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    add(files) {
      const { accepted, rejected } = validateImageFiles(files, items.length);
      if (accepted.length > 0) {
        items = [
          ...items,
          ...accepted.map((file) => ({
            id: deps.createId(),
            file,
            originalUrl: deps.createUrl(file),
            status: 'processing' as const,
            result: null,
            error: null,
          })),
        ];
        processAll();
        emit();
      }
      return rejected;
    },
    remove(id) {
      const item = items.find((candidate) => candidate.id === id);
      if (!item) return;
      cancel(id);
      settled.delete(id);
      revokeItem(item);
      items = items.filter((candidate) => candidate.id !== id);
      emit();
    },
    clear() {
      resetAll();
      emit();
    },
    setSettings(next) {
      settings = next;
      // Show the new state right away (stale results dim); start the work once the user pauses.
      emit();
      syncStatuses(keyOf(next));
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        processAll();
      }, debounceMs);
    },
    dispose() {
      resetAll();
      snapshot = { items, settings };
    },
  };
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type BatchDeps, createImageBatch } from './batch';
import type { OptimizedImage } from './codec';
import { DEFAULT_SETTINGS, type OptimizeSettings } from './logic/output';

interface Call {
  file: File;
  settings: OptimizeSettings;
  signal: AbortSignal;
  resolve: (output: OptimizedImage) => void;
  reject: (error: unknown) => void;
}

function setup(overrides: Partial<BatchDeps> = {}) {
  const calls: Call[] = [];
  const revoked: string[] = [];
  let urls = 0;
  let ids = 0;
  const batch = createImageBatch({
    optimize: (file, settings, signal) =>
      new Promise((resolve, reject) => {
        calls.push({ file, settings, signal, resolve, reject });
      }),
    createUrl: () => `blob:${String((urls += 1))}`,
    revokeUrl: (url) => {
      revoked.push(url);
    },
    createId: () => `id${String((ids += 1))}`,
    concurrency: 2,
    debounceMs: 100,
    ...overrides,
  });
  return { batch, calls, revoked };
}

const png = (name = 'a.png', size = 1000) =>
  new File([new Uint8Array(size)], name, { type: 'image/png' });

const output = (bytes: number, format: OptimizedImage['format'] = 'webp'): OptimizedImage => ({
  blob: new Blob([new Uint8Array(bytes)], { type: `image/${format}` }),
  format,
  fellBack: false,
  size: { width: 10, height: 10 },
  source: { width: 20, height: 20 },
});

async function flush() {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createImageBatch', () => {
  it('processes added files with limited concurrency and publishes results', async () => {
    const { batch, calls } = setup();
    const listener = vi.fn();
    batch.subscribe(listener);

    const rejected = batch.add([png('a.png'), png('b.png'), png('c.png')]);
    expect(rejected).toEqual([]);
    expect(batch.getSnapshot().items.map((item) => item.status)).toEqual([
      'processing',
      'processing',
      'processing',
    ]);
    await flush();
    expect(calls).toHaveLength(2); // concurrency limit

    calls[0]?.resolve(output(400));
    await flush();
    expect(calls).toHaveLength(3);
    const first = batch.getSnapshot().items[0];
    expect(first?.status).toBe('done');
    expect(first?.result?.fileName).toBe('a-optimized.webp');
    expect(first?.result?.url).toMatch(/^blob:/);
    expect(listener).toHaveBeenCalled();
  });

  it('returns rejected files without adding them', () => {
    const { batch } = setup();
    const rejected = batch.add([new File(['x'], 'notes.txt', { type: 'text/plain' })]);
    expect(rejected).toHaveLength(1);
    expect(batch.getSnapshot().items).toHaveLength(0);
  });

  it('re-processes after a settings change (debounced) and revokes the replaced result', async () => {
    const { batch, calls, revoked } = setup();
    batch.add([png()]);
    await flush();
    calls[0]?.resolve(output(400));
    await flush();
    const oldUrl = batch.getSnapshot().items[0]?.result?.url;

    batch.setSettings({ ...DEFAULT_SETTINGS, quality: 50 });
    expect(batch.getSnapshot().items[0]?.status).toBe('processing');
    expect(batch.getSnapshot().items[0]?.result?.url).toBe(oldUrl); // stale result stays visible
    batch.setSettings({ ...DEFAULT_SETTINGS, quality: 40 });
    await vi.advanceTimersByTimeAsync(100);
    expect(calls).toHaveLength(2); // one job for the final settings only
    expect(calls[1]?.settings.quality).toBe(40);

    calls[1]?.resolve(output(300));
    await flush();
    expect(batch.getSnapshot().items[0]?.status).toBe('done');
    expect(revoked).toContain(oldUrl);
  });

  it('aborts superseded jobs and never applies their results', async () => {
    const { batch, calls } = setup();
    batch.add([png()]);
    await flush();
    batch.setSettings({ ...DEFAULT_SETTINGS, format: 'jpeg' });
    await vi.advanceTimersByTimeAsync(100);
    await flush();
    expect(calls[0]?.signal.aborted).toBe(true);

    calls[0]?.resolve(output(999, 'webp')); // late result from the old settings
    calls[1]?.resolve(output(100, 'jpeg'));
    await flush();
    expect(batch.getSnapshot().items[0]?.result?.format).toBe('jpeg');
  });

  it('settles back without re-encoding when settings return to the previous value', async () => {
    const { batch, calls } = setup();
    batch.add([png()]);
    await flush();
    calls[0]?.resolve(output(400));
    await flush();

    batch.setSettings({ ...DEFAULT_SETTINGS, quality: 50 });
    batch.setSettings(DEFAULT_SETTINGS);
    expect(batch.getSnapshot().items[0]?.status).toBe('done');
    await vi.advanceTimersByTimeAsync(100);
    expect(calls).toHaveLength(1);
  });

  it('cancels a pending job when settings return to an already-settled value', async () => {
    const { batch, calls } = setup();
    batch.add([png()]);
    await flush();
    calls[0]?.resolve(output(400));
    await flush();

    batch.setSettings({ ...DEFAULT_SETTINGS, quality: 50 });
    await vi.advanceTimersByTimeAsync(100);
    expect(calls).toHaveLength(2);
    batch.setSettings(DEFAULT_SETTINGS);
    await vi.advanceTimersByTimeAsync(100);
    expect(calls[1]?.signal.aborted).toBe(true);
    calls[1]?.resolve(output(1));
    await flush();
    expect(batch.getSnapshot().items[0]?.result?.blob.size).toBe(400);
    expect(batch.getSnapshot().items[0]?.status).toBe('done');
  });

  it('shows per-item errors', async () => {
    const { batch, calls } = setup();
    batch.add([png()]);
    await flush();
    calls[0]?.reject(new Error('This image could not be read.'));
    await flush();
    expect(batch.getSnapshot().items[0]).toMatchObject({
      status: 'error',
      result: null,
      error: 'This image could not be read.',
    });
  });

  it('revokes URLs on remove, clear and dispose', async () => {
    const { batch, calls, revoked } = setup();
    batch.add([png('a.png'), png('b.png'), png('c.png')]);
    await flush();
    calls[0]?.resolve(output(10));
    await flush();
    const [a, b] = batch.getSnapshot().items;

    batch.remove(a?.id ?? '');
    expect(revoked).toEqual([a?.originalUrl, a?.result?.url]);
    expect(batch.getSnapshot().items).toHaveLength(2);

    batch.clear();
    expect(revoked).toContain(b?.originalUrl);
    expect(batch.getSnapshot().items).toHaveLength(0);
    expect(calls[1]?.signal.aborted).toBe(true);

    batch.add([png('d.png')]);
    const d = batch.getSnapshot().items[0];
    batch.dispose();
    expect(revoked).toContain(d?.originalUrl);
    expect(batch.getSnapshot().items).toHaveLength(0);
  });
});

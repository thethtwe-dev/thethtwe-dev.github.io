import { afterEach, describe, expect, it, vi } from 'vitest';

import { copyImageToClipboard, copyToClipboard, isImageClipboardSupported } from './clipboard';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('copyToClipboard', () => {
  it('writes text and reports success', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    await expect(copyToClipboard('hello')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('returns false when the API is missing or rejects', async () => {
    vi.stubGlobal('navigator', {});
    await expect(copyToClipboard('x')).resolves.toBe(false);
    vi.stubGlobal('navigator', {
      clipboard: { writeText: () => Promise.reject(new Error('denied')) },
    });
    await expect(copyToClipboard('x')).resolves.toBe(false);
  });
});

describe('image clipboard', () => {
  it('is unsupported without ClipboardItem', () => {
    vi.stubGlobal('navigator', { clipboard: { write: vi.fn() } });
    expect(isImageClipboardSupported()).toBe(false);
  });

  it('writes a PNG ClipboardItem when supported', async () => {
    const write = vi.fn((_items: unknown[]) => Promise.resolve());
    class FakeClipboardItem {
      static supports = (type: string) => type === 'image/png';
      readonly items: Record<string, unknown>;
      constructor(items: Record<string, unknown>) {
        this.items = items;
      }
    }
    vi.stubGlobal('navigator', { clipboard: { write } });
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);
    expect(isImageClipboardSupported()).toBe(true);
    const png = new Blob(['png'], { type: 'image/png' });
    await expect(copyImageToClipboard(png)).resolves.toBe(true);
    const [items] = write.mock.calls[0] ?? [];
    expect((items?.[0] as FakeClipboardItem).items).toEqual({ 'image/png': png });
  });
});

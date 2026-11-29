import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadText } from './download';

const createObjectURL = vi.fn((_blob: Blob) => 'blob:test-url');
const revokeObjectURL = vi.fn((_url: string) => undefined);

describe('downloadText', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('clicks a temporary link with the filename, then revokes the object URL', () => {
    const clicked: { download: string; href: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push({ download: this.download, href: this.href });
    });

    downloadText('{"a":1}', 'data.json', 'application/json');

    expect(clicked).toEqual([{ download: 'data.json', href: 'blob:test-url' }]);
    const [blob] = createObjectURL.mock.calls[0] ?? [];
    expect(blob).toBeInstanceOf(Blob);
    expect(blob?.type).toBe('application/json');
    expect(document.querySelector('a[download]')).toBeNull();

    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-url');
  });
});

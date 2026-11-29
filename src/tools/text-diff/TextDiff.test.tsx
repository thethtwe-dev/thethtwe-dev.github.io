import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import TextDiff from './TextDiff';

const downloads: { name: string; blob: Blob | undefined }[] = [];
const blobs: Blob[] = [];

beforeEach(() => {
  downloads.length = 0;
  blobs.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    blobs.push(blob);
    return `blob:${blobs.length}`;
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push({ name: this.download, blob: blobs[Number(this.href.split(':')[1]) - 1] });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function setup() {
  const user = userEvent.setup();
  render(<TextDiff />);
  const original = () => screen.getByRole('textbox', { name: /original/i });
  const modified = () => screen.getByRole('textbox', { name: /modified/i });
  async function fill(a: string, b: string) {
    await user.clear(original());
    if (a) {
      await user.click(original());
      await user.paste(a);
    }
    await user.clear(modified());
    if (b) {
      await user.click(modified());
      await user.paste(b);
    }
  }
  const stats = () =>
    screen.getAllByText(/added$|removed$|unchanged$/).map((badge) => badge.textContent);
  return { user, original, modified, fill, stats };
}

describe('TextDiff', () => {
  it('shows an empty state, then diffs the sample with stats', async () => {
    const { user, stats } = setup();
    expect(screen.getByText(/paste two versions/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    expect(stats()).toEqual(['+7 added', '−5 removed', '7 unchanged']);
    expect(screen.getByRole('region', { name: /side-by-side diff/i })).toBeInTheDocument();
  });

  it('renders split and unified views with line numbers, signs and word highlights', async () => {
    const { user, fill } = setup();
    await fill('one\nconst a = 1;\nthree\n', 'one\nconst b = 1;\nthree\n');

    const split = screen.getByRole('region', { name: /side-by-side diff/i });
    expect(within(split).getByText('a', { selector: 'mark' })).toBeInTheDocument();
    expect(within(split).getByText('b', { selector: 'mark' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Unified' }));
    const unified = screen.getByRole('region', { name: /unified diff/i });
    expect(within(unified).getByText('Removed:')).toBeInTheDocument();
    expect(within(unified).getByText('Added:')).toBeInTheDocument();
    expect(unified.textContent).toContain('−');
    expect(unified.textContent).toContain('+');
  });

  it('applies ignore-whitespace and ignore-case options', async () => {
    const { user, fill, stats } = setup();
    await fill('Hello  World\n', 'hello world\n');
    expect(stats()).toEqual(['+1 added', '−1 removed', '0 unchanged']);
    await user.click(screen.getByRole('switch', { name: /ignore whitespace/i }));
    expect(stats()).toEqual(['+1 added', '−1 removed', '0 unchanged']);
    await user.click(screen.getByRole('switch', { name: /ignore case/i }));
    expect(screen.getByText('No differences')).toBeInTheDocument();
  });

  it('collapses unchanged lines unless asked to show them', async () => {
    const { user, fill } = setup();
    const lines = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`);
    await fill(lines.join('\n'), lines.map((line, i) => (i === 15 ? 'CHANGED' : line)).join('\n'));
    expect(screen.getByText(/⋯ 12 unchanged lines/)).toBeInTheDocument();
    await user.click(screen.getByRole('switch', { name: /show unchanged lines/i }));
    expect(screen.queryByText(/⋯ \d+ unchanged lines/)).not.toBeInTheDocument();
    expect(screen.getAllByText('line 1')).toHaveLength(2);
  });

  it('swaps the two sides', async () => {
    const { user, fill, original, stats } = setup();
    await fill('a\n', 'a\nb\nc\n');
    expect(stats()).toEqual(['+2 added', '−0 removed', '1 unchanged']);
    await user.click(screen.getByRole('button', { name: /swap/i }));
    expect(original()).toHaveValue('a\nb\nc\n');
    expect(stats()).toEqual(['+0 added', '−2 removed', '1 unchanged']);
  });

  it('exports a unified patch to download and copy', async () => {
    const { user, fill } = setup();
    await fill('one\ntwo\n', 'one\n2\n');
    await user.click(screen.getByRole('button', { name: '.patch' }));
    expect(downloads[0]?.name).toBe('changes.patch');
    expect(await downloads[0]?.blob?.text()).toBe(
      '--- a/original.txt\n+++ b/modified.txt\n@@ -1,2 +1,2 @@\n one\n-two\n+2\n',
    );
    expect(screen.getByRole('button', { name: /copy patch/i })).toBeEnabled();
  });

  it('clears both inputs and never writes to web storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { user, original, modified } = setup();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    await user.click(screen.getByRole('button', { name: /^clear$/i }));
    expect(original()).toHaveValue('');
    expect(modified()).toHaveValue('');
    expect(setItem).not.toHaveBeenCalled();
    expect(window.localStorage).toHaveLength(0);
  });
});

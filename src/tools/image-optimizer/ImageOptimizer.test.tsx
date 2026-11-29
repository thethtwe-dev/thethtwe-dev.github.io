import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadBlob } from '@/utils/download';

import type { OptimizedImage } from './codec';
import ImageOptimizer from './ImageOptimizer';
import type { OptimizeSettings } from './logic/output';

vi.mock('./codec', () => ({
  optimizeImage: vi.fn((file: File, settings: OptimizeSettings): Promise<OptimizedImage> => {
    const bytes = Math.round(file.size * (settings.quality / 200));
    return Promise.resolve({
      blob: new Blob([new Uint8Array(bytes)], { type: `image/${settings.format}` }),
      format: settings.format,
      fellBack: false,
      size: { width: 800, height: 600 },
      source: { width: 1600, height: 1200 },
    });
  }),
}));

vi.mock('@/utils/download', () => ({ downloadBlob: vi.fn() }));

const revokeObjectURL = vi.fn((_url: string) => undefined);
let urlCount = 0;

beforeEach(() => {
  urlCount = 0;
  revokeObjectURL.mockClear();
  URL.createObjectURL = () => `blob:test-${String((urlCount += 1))}`;
  URL.revokeObjectURL = revokeObjectURL;
});

const image = (name: string, size = 10_000, type = 'image/png') =>
  new File([new Uint8Array(size)], name, { type });

describe('ImageOptimizer', () => {
  it('optimizes uploaded images and shows sizes, savings and a preview', async () => {
    const user = userEvent.setup();
    render(<ImageOptimizer />);
    expect(screen.getByText('No images yet')).toBeInTheDocument();

    await user.upload(screen.getByLabelText(/drop images here/i), [
      image('photo.png'),
      image('logo.png'),
    ]);

    const list = await screen.findByRole('list', { name: 'Images' });
    await waitFor(() => {
      expect(within(list).getAllByText('59% smaller')).toHaveLength(2); // 82% quality → 41% of size
    });
    expect(screen.getByText(/2 of 2 optimized/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Optimized photo.png' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Before' }));
    expect(screen.getByRole('img', { name: 'Original photo.png' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Preview logo.png' }));
    expect(screen.getByRole('img', { name: /logo\.png/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /download all \(\.zip\)/i })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Download photo-optimized.webp' }));
    expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'photo-optimized.webp');
  });

  it('re-encodes when settings change and adapts the controls to the format', async () => {
    const user = userEvent.setup();
    render(<ImageOptimizer />);
    await user.upload(screen.getByLabelText(/drop images here/i), [image('photo.png')]);
    await screen.findByRole('button', { name: 'Download photo-optimized.webp' });

    await user.click(screen.getByRole('radio', { name: 'JPEG' }));
    expect(screen.getByRole('group', { name: 'Background' })).toBeInTheDocument();
    await screen.findByRole('button', { name: 'Download photo-optimized.jpg' });

    await user.click(screen.getByRole('radio', { name: 'PNG' }));
    expect(screen.getByRole('slider', { name: /quality/i })).toBeDisabled();
    expect(screen.getByText(/png is lossless/i)).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Background' })).not.toBeInTheDocument();
  });

  it('validates resize inputs inline', async () => {
    const user = userEvent.setup();
    render(<ImageOptimizer />);
    await user.type(screen.getByLabelText('Max width'), '12.5');
    expect(screen.getByText(/whole number/i)).toBeInTheDocument();
  });

  it('skips unsupported files with a reason', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<ImageOptimizer />);
    await user.upload(screen.getByLabelText(/drop images here/i), [
      new File(['%PDF'], 'report.pdf', { type: 'application/pdf' }),
    ]);
    expect(screen.getByText('1 file was skipped')).toBeInTheDocument();
    expect(screen.getByText('report.pdf')).toBeInTheDocument();
  });

  it('revokes blob URLs when images are removed or cleared', async () => {
    const user = userEvent.setup();
    render(<ImageOptimizer />);
    await user.upload(screen.getByLabelText(/drop images here/i), [image('a.png'), image('b.png')]);
    await waitFor(() => {
      expect(screen.getAllByText('59% smaller')).not.toHaveLength(0);
    });
    await screen.findByRole('button', { name: 'Download b-optimized.webp' });

    await user.click(screen.getByRole('button', { name: 'Remove a.png' }));
    expect(screen.queryByRole('button', { name: 'Remove a.png' })).not.toBeInTheDocument();
    expect(revokeObjectURL).toHaveBeenCalledTimes(2); // original + optimized

    await user.click(screen.getByRole('button', { name: /clear all/i }));
    expect(screen.getByText('No images yet')).toBeInTheDocument();
    expect(revokeObjectURL).toHaveBeenCalledTimes(4);
  });
});

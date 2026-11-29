import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadBlob, downloadText } from '@/utils/download';

import Base64Encoder from './Base64Encoder';

vi.mock('@/utils/download', () => ({ downloadBlob: vi.fn(), downloadText: vi.fn() }));

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);

beforeEach(() => {
  vi.mocked(downloadBlob).mockClear();
  vi.mocked(downloadText).mockClear();
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => undefined;
});

const base64Panel = () => screen.getByRole('tabpanel', { name: 'Base64' });

describe('Base64 & URL Encoder — Base64', () => {
  it('encodes Burmese text and swaps back to decode it', async () => {
    const user = userEvent.setup();
    render(<Base64Encoder />);
    const panel = base64Panel();
    await user.type(within(panel).getByLabelText('Text to encode'), 'မင်္ဂလာပါ');
    const output = within(panel).getByLabelText('Base64');
    expect(output).toHaveValue('4YCZ4YCE4YC64YC54YCC4YCc4YCs4YCV4YCr');
    expect(within(panel).getByText('9 characters · 27 bytes')).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Swap' }));
    expect(within(panel).getByRole('radio', { name: 'Decode' })).toBeChecked();
    expect(within(panel).getByLabelText('Decoded text')).toHaveValue('မင်္ဂလာပါ');

    // This Base64 has no + or /, so it is valid Base64URL too.
    await user.click(within(panel).getByRole('radio', { name: 'Base64URL' }));
    expect(within(panel).getByLabelText('Decoded text')).toHaveValue('မင်္ဂလာပါ');

    const input = within(panel).getByLabelText(/base64 or data/i);
    await user.clear(input);
    await user.type(input, 'aGVsbG8/Pg==');
    expect(within(panel).getByLabelText('Decoded text')).toHaveValue('');
    expect(within(panel).getByText(/looks like standard Base64/)).toBeInTheDocument();
    await user.click(within(panel).getByRole('radio', { name: 'Standard' }));
    expect(within(panel).getByLabelText('Decoded text')).toHaveValue('hello?>');
  });

  it('turns a file into a data URI and downloads it as text', async () => {
    const user = userEvent.setup();
    render(<Base64Encoder />);
    const panel = base64Panel();
    await user.click(within(panel).getByRole('radio', { name: 'File' }));
    await user.upload(
      within(panel).getByLabelText(/drop any file/i),
      new File([PNG], 'dot.png', { type: 'image/png' }),
    );
    const output = await within(panel).findByLabelText('Data URI');
    expect(output).toHaveValue('data:image/png;base64,iVBORw0KGgoAAAAN');

    await user.click(within(panel).getByRole('switch', { name: /data: uri/i }));
    expect(within(panel).getByLabelText('Base64')).toHaveValue('iVBORw0KGgoAAAAN');
    await user.click(within(panel).getByRole('button', { name: '.txt' }));
    expect(downloadText).toHaveBeenCalledWith('iVBORw0KGgoAAAAN', 'dot.txt');
  });

  it('decodes a data URI to downloadable bytes with an image preview', async () => {
    const user = userEvent.setup();
    render(<Base64Encoder />);
    const panel = base64Panel();
    await user.click(within(panel).getByRole('radio', { name: 'Decode' }));
    await user.type(
      within(panel).getByLabelText(/base64 or data/i),
      'data:image/png;base64,iVBORw0KGgoAAAAN',
    );
    expect(within(panel).getByText(/not text — download them below/)).toBeInTheDocument();
    expect(within(panel).getByText(/Decoded: 12 B · image\/png/)).toBeInTheDocument();
    await waitFor(() => {
      expect(within(panel).getByRole('img', { name: 'Decoded image preview' })).toHaveAttribute(
        'src',
        'blob:preview',
      );
    });

    await user.click(within(panel).getByRole('button', { name: 'Download decoded.png' }));
    const [blob, name] = vi.mocked(downloadBlob).mock.calls[0] ?? [];
    expect(name).toBe('decoded.png');
    expect(blob?.type).toBe('application/octet-stream');
    expect([...new Uint8Array((await blob?.arrayBuffer()) ?? new ArrayBuffer(0))]).toEqual([
      ...PNG,
    ]);
  });
});

describe('Base64 & URL Encoder — URL and entities', () => {
  it('decodes the sample URL and lists its query parameters', async () => {
    const user = userEvent.setup();
    render(<Base64Encoder />);
    await user.click(screen.getByRole('tab', { name: 'URL' }));
    const panel = screen.getByRole('tabpanel', { name: 'URL' });
    expect(within(panel).getByLabelText('Decoded')).toHaveValue(
      'https://example.com/search?q=hello world&lang=my&city=Yangon Region',
    );
    const table = within(panel).getByRole('region', { name: 'Query parameters' });
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(table).getByText('Yangon Region')).toBeInTheDocument();

    await user.click(within(panel).getByRole('switch', { name: /\+ means space/i }));
    expect(within(panel).getByLabelText('Decoded')).toHaveValue(
      'https://example.com/search?q=hello world&lang=my&city=Yangon+Region',
    );
    await user.click(within(panel).getByRole('button', { name: 'Swap' }));
    expect(within(panel).getByLabelText('Encoded')).toHaveValue(
      'https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dhello%20world%26lang%3Dmy%26city%3DYangon%2BRegion',
    );
  });

  it('escapes and decodes HTML entities', async () => {
    const user = userEvent.setup();
    render(<Base64Encoder />);
    await user.click(screen.getByRole('tab', { name: 'HTML entities' }));
    const panel = screen.getByRole('tabpanel', { name: 'HTML entities' });
    expect(within(panel).getByLabelText('Escaped HTML')).toHaveValue(
      '&lt;p class=&quot;note&quot;&gt;Tom &amp; Jerry’s café — မင်္ဂလာပါ&lt;/p&gt;',
    );
    await user.click(within(panel).getByRole('radio', { name: 'Non-ASCII too' }));
    expect(within(panel).getByLabelText<HTMLTextAreaElement>('Escaped HTML').value).toContain(
      'caf&#xE9;',
    );

    await user.click(within(panel).getByRole('button', { name: 'Swap' }));
    expect(within(panel).getByLabelText('Decoded text')).toHaveValue(
      '<p class="note">Tom & Jerry’s café — မင်္ဂလာပါ</p>',
    );
  });
});

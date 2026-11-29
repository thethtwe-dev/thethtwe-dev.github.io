import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadBlob } from '@/utils/download';

import { UNICODE_SAMPLE, ZAWGYI_SAMPLE } from './logic/sample';
import ZawgyiUnicode from './ZawgyiUnicode';

vi.mock('@/utils/download', () => ({ downloadBlob: vi.fn() }));

beforeEach(() => {
  vi.mocked(downloadBlob).mockClear();
});

const Z_COUNTRY = 'ျမန္မာႏိုင္ငံ';
const U_COUNTRY = 'မြန်မာနိုင်ငံ';

describe('ZawgyiUnicode — text', () => {
  it('auto-detects Zawgyi, converts to Unicode, and swaps back', async () => {
    const user = userEvent.setup();
    render(<ZawgyiUnicode />);
    const panel = screen.getByRole('tabpanel', { name: 'Text' });
    expect(within(panel).getByText('Non-Myanmar / Empty')).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: /zawgyi sample/i }));
    expect(within(panel).getByText('Zawgyi')).toBeInTheDocument();
    const output = within(panel).getByLabelText('Output (Unicode)');
    await waitFor(() => {
      expect(output).toHaveValue(UNICODE_SAMPLE);
    });
    expect(within(panel).getByText(/4 of 4 lines changed/)).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Swap' }));
    expect(within(panel).getByLabelText('Input')).toHaveValue(UNICODE_SAMPLE);
    expect(within(panel).getByText('Unicode', { selector: 'span' })).toBeInTheDocument();
    await waitFor(() => {
      expect(within(panel).getByLabelText<HTMLTextAreaElement>('Output (Zawgyi)').value).toContain(
        'လူတိုင္းသည္',
      );
    });
    expect(within(panel).getByText(/zawgyi output looks garbled here/i)).toBeInTheDocument();
  });

  it('honours an explicit direction', async () => {
    const user = userEvent.setup();
    render(<ZawgyiUnicode />);
    const panel = screen.getByRole('tabpanel', { name: 'Text' });
    await user.click(within(panel).getByRole('radio', { name: 'Zawgyi → Unicode' }));
    await user.type(within(panel).getByLabelText('Input'), Z_COUNTRY);
    await waitFor(() => {
      expect(within(panel).getByLabelText('Output (Unicode)')).toHaveValue(U_COUNTRY);
    });
  });
});

describe('ZawgyiUnicode — file', () => {
  const srt = [
    '1',
    '00:00:01,000 --> 00:00:03,500',
    Z_COUNTRY,
    '',
    '2',
    '00:00:04,000 --> 00:00:06,000',
    ZAWGYI_SAMPLE.split('\n')[1] ?? '',
    '',
  ].join('\r\n');

  it('converts subtitle dialogue, keeps timestamps, and downloads with an optional BOM', async () => {
    const user = userEvent.setup();
    render(<ZawgyiUnicode />);
    await user.click(screen.getByRole('tab', { name: /file/i }));
    const panel = screen.getByRole('tabpanel', { name: /file/i });

    await user.upload(within(panel).getByLabelText(/drop a subtitle or text file/i), [
      new File([srt], 'movie.srt', { type: 'application/x-subrip' }),
    ]);
    expect(await within(panel).findByText(/SRT · .* · 8 lines · 2 cues/)).toBeInTheDocument();
    expect(within(panel).getByText('Zawgyi')).toBeInTheDocument();
    const preview = within(panel).getByRole('region', { name: 'Preview' });
    expect(within(preview).getAllByRole('listitem')).toHaveLength(2);
    expect(within(preview).getByText(U_COUNTRY)).toBeInTheDocument();

    const download = within(panel).getByRole('button', { name: /download converted file/i });
    await waitFor(() => {
      expect(download).toBeEnabled();
    });
    expect(
      within(panel).getByText(/movie-unicode\.srt · 2 of 8 lines changed/),
    ).toBeInTheDocument();
    await user.click(download);
    const [blob, name] = vi.mocked(downloadBlob).mock.calls[0] ?? [];
    expect(name).toBe('movie-unicode.srt');
    const text = new TextDecoder().decode(await blob?.arrayBuffer());
    expect(text.split('\r\n').slice(0, 3)).toEqual([
      '1',
      '00:00:01,000 --> 00:00:03,500',
      U_COUNTRY,
    ]);
    expect(text).toContain(UNICODE_SAMPLE.split('\n')[1]);

    await user.click(within(panel).getByRole('switch', { name: /utf-8 bom/i }));
    await user.click(download);
    const [withBom] = vi.mocked(downloadBlob).mock.calls[1] ?? [];
    expect([
      ...new Uint8Array((await withBom?.arrayBuffer()) ?? new ArrayBuffer(0)).slice(0, 3),
    ]).toEqual([0xef, 0xbb, 0xbf]);
  });

  it('rejects unsupported files with a clear message', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<ZawgyiUnicode />);
    await user.click(screen.getByRole('tab', { name: /file/i }));
    const panel = screen.getByRole('tabpanel', { name: /file/i });
    await user.upload(within(panel).getByLabelText(/drop a subtitle or text file/i), [
      new File(['x'], 'notes.docx'),
    ]);
    expect(within(panel).getByRole('alert')).toHaveTextContent(
      'notes.docx: Choose a .srt, .vtt, .txt, .md or .csv file.',
    );
  });
});

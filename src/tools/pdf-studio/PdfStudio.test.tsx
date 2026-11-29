import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { degrees, PDFDocument } from 'pdf-lib';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadBlob } from '@/utils/download';

import { TINY_PNG } from './logic/fixtures';
import PdfStudio from './PdfStudio';

vi.mock('@/utils/download', () => ({ downloadBlob: vi.fn() }));

beforeEach(() => {
  vi.mocked(downloadBlob).mockClear();
  URL.createObjectURL = () => 'blob:thumbnail';
  URL.revokeObjectURL = () => undefined;
});

/** A PDF of square pages with the given sizes (page order is visible in the output). */
async function pdfFile(name: string, sizes: number[]): Promise<File> {
  const document = await PDFDocument.create();
  for (const size of sizes) document.addPage([size, size]);
  return new File([new Uint8Array(await document.save())], name, { type: 'application/pdf' });
}

async function downloaded(): Promise<{
  name: string;
  pages: { size: number; rotation: number }[];
}> {
  await waitFor(() => {
    expect(downloadBlob).toHaveBeenCalled();
  });
  const [blob, name] = vi.mocked(downloadBlob).mock.calls[0] ?? [];
  if (!blob || name === undefined) throw new Error('nothing downloaded');
  const document = await PDFDocument.load(new Uint8Array(await blob.arrayBuffer()));
  return {
    name,
    pages: document
      .getPages()
      .map((page) => ({ size: page.getWidth(), rotation: page.getRotation().angle })),
  };
}

describe('PdfStudio', () => {
  it('merges PDFs in the chosen order', async () => {
    const user = userEvent.setup();
    render(<PdfStudio />);
    const panel = screen.getByRole('tabpanel', { name: 'Merge PDFs' });
    const merge = within(panel).getByRole('button', { name: /merge & download/i });

    await user.upload(within(panel).getByLabelText(/drop pdf files here/i), [
      await pdfFile('a.pdf', [100, 200]),
    ]);
    expect(within(panel).getByText('Add at least two PDFs to merge.')).toBeInTheDocument();
    expect(merge).toHaveAttribute('aria-disabled', 'true');

    await user.upload(within(panel).getByLabelText(/drop pdf files here/i), [
      await pdfFile('b.pdf', [300]),
    ]);
    await within(panel).findByText(/1 page ·/);
    expect(within(panel).getByText(/3 pages · .* in total/)).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Move b.pdf up' }));
    expect(within(panel).getByText('b.pdf moved to position 1 of 2.')).toBeInTheDocument();
    const list = within(panel).getByRole('list', { name: 'PDFs to merge' });
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('b.pdf');

    await user.click(merge);
    const result = await downloaded();
    expect(result.name).toBe('merged.pdf');
    expect(result.pages.map((page) => page.size)).toEqual([300, 100, 200]);
    expect(await within(panel).findByText(/Downloaded merged\.pdf · 3 pages/)).toBeInTheDocument();
  });

  it('flags PDFs that cannot be read', async () => {
    const user = userEvent.setup();
    render(<PdfStudio />);
    const panel = screen.getByRole('tabpanel', { name: 'Merge PDFs' });
    await user.upload(within(panel).getByLabelText(/drop pdf files here/i), [
      new File(['not a pdf'], 'fake.pdf', { type: 'application/pdf' }),
      await pdfFile('ok.pdf', [100]),
    ]);
    expect(
      await within(panel).findByText(
        '“fake.pdf” could not be read. It may be damaged or not a real PDF.',
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText('Remove the files that can’t be read to continue.'),
    ).toBeInTheDocument();
  });

  it('extracts, removes and rotates pages with validated ranges', async () => {
    const user = userEvent.setup();
    render(<PdfStudio />);
    await user.click(screen.getByRole('tab', { name: 'Split & Rotate' }));
    const panel = screen.getByRole('tabpanel', { name: 'Split & Rotate' });

    await user.upload(within(panel).getByLabelText(/drop a pdf here/i), [
      await pdfFile('report.pdf', [100, 200, 300, 400]),
    ]);
    await within(panel).findByText(/4 pages ·/);
    const pages = within(panel).getByLabelText('Pages');

    await user.type(pages, '2-5');
    expect(
      within(panel).getByText('Page 5 doesn’t exist. This PDF has 4 pages.'),
    ).toBeInTheDocument();

    await user.clear(pages);
    await user.type(pages, '2-3');
    expect(within(panel).getByText('Selected 2 pages: 2–3')).toBeInTheDocument();

    await user.click(within(panel).getByRole('radio', { name: /remove selected pages/i }));
    await user.click(within(panel).getByRole('radio', { name: '90°' }));
    expect(within(panel).getByLabelText('Output file name')).toHaveValue('report-edited.pdf');
    await user.click(within(panel).getByRole('button', { name: /build & download/i }));

    const result = await downloaded();
    expect(result.name).toBe('report-edited.pdf');
    expect(result.pages).toEqual([
      { size: 100, rotation: 90 },
      { size: 400, rotation: 90 },
    ]);
  });

  it('turns images into a PDF', async () => {
    const user = userEvent.setup();
    render(<PdfStudio />);
    await user.click(screen.getByRole('tab', { name: 'Images → PDF' }));
    const panel = screen.getByRole('tabpanel', { name: 'Images → PDF' });

    await user.upload(within(panel).getByLabelText(/drop images here/i), [
      new File([TINY_PNG], 'icon.png', { type: 'image/png' }),
      new File([TINY_PNG], 'icon-2.png', { type: 'image/png' }),
    ]);
    expect(within(panel).getAllByRole('listitem')).toHaveLength(2);
    await user.click(within(panel).getByRole('radio', { name: 'Letter' }));
    await user.click(within(panel).getByRole('button', { name: /create & download pdf/i }));

    const result = await downloaded();
    expect(result.name).toBe('images.pdf');
    expect(result.pages).toHaveLength(2);
    expect(result.pages[0]?.size).toBeCloseTo(792); // landscape Letter for a wide image
  });

  it('adds the chosen rotation to each page’s existing rotation', async () => {
    const document = await PDFDocument.create();
    document.addPage([100, 100]).setRotation(degrees(180));
    const user = userEvent.setup();
    render(<PdfStudio />);
    await user.click(screen.getByRole('tab', { name: 'Split & Rotate' }));
    const panel = screen.getByRole('tabpanel', { name: 'Split & Rotate' });
    await user.upload(within(panel).getByLabelText(/drop a pdf here/i), [
      new File([new Uint8Array(await document.save())], 'turned.pdf', { type: 'application/pdf' }),
    ]);
    await within(panel).findByText(/1 page ·/);
    await user.click(within(panel).getByRole('radio', { name: '270°' }));
    expect(within(panel).getByLabelText('Output file name')).toHaveValue('turned-rotated.pdf');
    await user.click(within(panel).getByRole('button', { name: /build & download/i }));
    expect((await downloaded()).pages).toEqual([{ size: 100, rotation: 90 }]);
  });
});

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadText } from '@/utils/download';

import InvoiceMaker from './InvoiceMaker';
import { serializeDraft } from './logic/draft';
import { sampleInvoice } from './logic/invoice';

vi.mock('@/utils/download', () => ({ downloadText: vi.fn(), downloadBlob: vi.fn() }));

beforeEach(() => {
  vi.mocked(downloadText).mockClear();
  URL.createObjectURL = () => 'blob:logo';
  URL.revokeObjectURL = () => undefined;
});

const preview = () => screen.getByRole('article', { name: /preview/i });
const grandTotal = () =>
  within(screen.getByLabelText('Totals')).getByText('Grand total').nextElementSibling?.textContent;
const previewRows = () =>
  within(within(preview()).getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent);

describe('InvoiceMaker', () => {
  it('starts with today’s dates and edits line items with exact totals', async () => {
    const user = userEvent.setup();
    render(<InvoiceMaker />);
    const year = String(new Date().getFullYear());
    expect(screen.getByLabelText('Number')).toHaveValue(`INV-${year}-001`);
    expect(screen.getByLabelText<HTMLInputElement>('Issue date').value).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );

    const items = screen.getByRole('list', { name: 'Line items' });
    await user.type(within(items).getByLabelText('Description'), 'Web design');
    const quantity = within(items).getByLabelText('Quantity');
    await user.clear(quantity);
    await user.type(quantity, '2');
    await user.type(within(items).getByLabelText('Unit price'), '150000');
    expect(within(preview()).getByText('Web design')).toBeInTheDocument();
    expect(grandTotal()).toBe('Ks 300,000');

    await user.click(screen.getByRole('button', { name: 'Duplicate Web design' }));
    await user.click(screen.getByRole('button', { name: /add item/i }));
    expect(within(items).getAllByRole('listitem')).toHaveLength(3);
    const descriptions = within(items).getAllByLabelText('Description');
    await user.type(descriptions[2] ?? document.body, 'Hosting');
    await user.click(screen.getByRole('button', { name: 'Move Hosting up' }));
    expect(previewRows()[1]).toContain('Hosting');
    await user.click(screen.getByRole('button', { name: 'Remove Hosting' }));
    expect(within(items).getAllByRole('listitem')).toHaveLength(2);
    expect(grandTotal()).toBe('Ks 600,000');
  });

  it('formats money for the chosen currency', async () => {
    const user = userEvent.setup();
    render(<InvoiceMaker />);
    const items = screen.getByRole('list', { name: 'Line items' });
    await user.type(within(items).getByLabelText('Unit price'), '19.999');
    await user.selectOptions(screen.getByLabelText('Currency'), 'USD');
    expect(previewRows()[0]).toContain('$19.999');
    expect(previewRows()[0]).toContain('$20.00');
    await user.selectOptions(screen.getByLabelText('Currency'), 'JPY');
    expect(previewRows()[0]).toContain('¥20');
  });

  it('loads the sample, exports a draft and imports it back', async () => {
    const user = userEvent.setup();
    render(<InvoiceMaker />);
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    expect(within(preview()).getByText('Golden Lotus Tea House')).toBeInTheDocument();
    expect(within(preview()).getByText('Ks 1,321,713')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /export draft/i }));
    const [json, name] = vi.mocked(downloadText).mock.calls[0] ?? [];
    expect(name).toMatch(/^INV-\d{4}-001-draft\.json$/);
    expect(JSON.parse(json ?? '')).toMatchObject({ format: 'thethtwe-tools/invoice-draft' });

    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await user.click(screen.getByRole('button', { name: /click again to reset/i }));
    expect(within(preview()).queryByText('Golden Lotus Tea House')).not.toBeInTheDocument();

    const draft = serializeDraft(
      { ...sampleInvoice(new Date(2026, 0, 1), () => crypto.randomUUID()), number: 'INV-IMPORTED' },
      null,
    );
    await user.upload(
      screen.getByLabelText(/import draft/i),
      new File([draft], 'draft.json', { type: 'application/json' }),
    );
    expect(await screen.findByDisplayValue('INV-IMPORTED')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Invoice status' })).toHaveTextContent(
      'Imported draft.json.',
    );
  });

  it('rejects an invalid draft with the reasons', async () => {
    const user = userEvent.setup();
    render(<InvoiceMaker />);
    const bad = JSON.stringify({
      format: 'thethtwe-tools/invoice-draft',
      version: 1,
      invoice: {},
      logo: null,
    });
    await user.upload(
      screen.getByLabelText(/import draft/i),
      new File([bad], 'bad.json', { type: 'application/json' }),
    );
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('This draft could not be imported');
    expect(alert).toHaveTextContent('invoice.type: is missing');
  });

  it('prints only the sheet through a print root and validates logos', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    render(<InvoiceMaker />);
    await user.click(screen.getByRole('button', { name: /print \/ save as pdf/i }));
    expect(print).toHaveBeenCalledOnce();
    const root = document.body.querySelector(':scope > [data-print-root]');
    expect(root).not.toBeNull();
    expect(root).toHaveClass('hidden', 'print:block');

    await user.upload(
      screen.getByLabelText(/add logo/i),
      new File(['GIF89a'], 'logo.gif', { type: 'image/gif' }),
    );
    expect(screen.getByText('Choose a PNG, JPEG or WebP image.')).toBeInTheDocument();
    await user.upload(
      screen.getByLabelText(/add logo/i),
      new File(['png'], 'logo.png', { type: 'image/png' }),
    );
    expect(screen.getByRole('img', { name: 'Logo' })).toHaveAttribute('src', 'blob:logo');
    await user.click(screen.getByRole('button', { name: /remove logo/i }));
    expect(screen.queryByRole('img', { name: 'Logo' })).not.toBeInTheDocument();
  });
});

import { describe, expect, it } from 'vitest';

import { dec } from '@/utils/rational';

import { addDays, formatDisplayDate, isIsoDate, toIsoDate } from './dates';
import { MAX_ITEMS, parseDraft, serializeDraft } from './draft';
import { computeTotals, createInvoice, type InvoiceData, sampleInvoice } from './invoice';
import {
  formatMoney,
  formatQuantity,
  formatUnitPrice,
  minorToDecimal,
  toMinorUnits,
} from './money';

let counter = 0;
const createId = () => `id-${String((counter += 1))}`;
const TODAY = new Date(2026, 10, 29); // 29 Nov 2026, local time

function invoiceWith(patch: Partial<InvoiceData>): InvoiceData {
  return { ...createInvoice(TODAY, createId), ...patch };
}

const item = (quantity: string, unitPrice: string) => ({
  id: createId(),
  description: 'x',
  quantity,
  unitPrice,
});

describe('money', () => {
  it('rounds to minor units half away from zero', () => {
    expect(toMinorUnits(dec('1.005'), 2)).toBe(101n);
    expect(toMinorUnits(dec('1.004'), 2)).toBe(100n);
    expect(toMinorUnits(dec('-1.005'), 2)).toBe(-101n);
    expect(toMinorUnits(dec('2.5'), 0)).toBe(3n);
    expect(toMinorUnits(dec('0.1'), 2) + toMinorUnits(dec('0.2'), 2)).toBe(30n);
  });

  it('formats with each currency’s precision and symbol', () => {
    expect(formatMoney(1500000n, 'MMK')).toBe('Ks 1,500,000');
    expect(formatMoney(123450n, 'USD')).toBe('$1,234.50');
    expect(formatMoney(5n, 'THB')).toBe('฿0.05');
    expect(formatMoney(100n, 'SGD')).toBe('S$1.00');
    expect(formatMoney(-1000n, 'EUR')).toBe('−€10.00');
    expect(formatMoney(999n, 'GBP')).toBe('£9.99');
    expect(formatMoney(1234n, 'JPY')).toBe('¥1,234');
    expect(formatMoney(123456789012345678901234567890n, 'USD')).toBe(
      '$1,234,567,890,123,456,789,012,345,678.90',
    );
    expect(minorToDecimal(7n, 2)).toBe('0.07');
    expect(formatUnitPrice('0.005', 'USD')).toBe('$0.005');
    expect(formatUnitPrice('45000', 'MMK')).toBe('Ks 45,000');
    expect(formatUnitPrice('x', 'MMK')).toBe('—');
    expect(formatQuantity('1250')).toBe('1,250');
    expect(formatQuantity('1.5')).toBe('1.5');
  });
});

describe('computeTotals', () => {
  it('sums exact line totals, then discount, tax on the discounted amount, and shipping', () => {
    const totals = computeTotals(
      invoiceWith({
        currency: 'USD',
        items: [item('3', '19.99'), item('0.5', '0.01'), item('2', '0.1')],
        discount: { kind: 'percent', value: '10' },
        tax: { label: 'VAT', rate: '7' },
        shipping: { label: 'Delivery', amount: '5' },
      }),
    );
    // 59.97 + 0.005→0.01 + 0.20 = 60.18; −6.018→6.02 = 54.16; +7% = 3.7912→3.79; +5.00
    expect(totals.lines.map((line) => line.amount)).toEqual([5997n, 1n, 20n]);
    expect(totals).toMatchObject({
      subtotal: 6018n,
      discount: 602n,
      discountPercent: '10',
      taxable: 5416n,
      tax: 379n,
      shipping: 500n,
      total: 6295n,
      hasErrors: false,
    });
  });

  it('uses whole kyat for MMK and supports fixed discounts', () => {
    const totals = computeTotals(
      invoiceWith({
        currency: 'MMK',
        items: [item('1', '850000'), item('8', '45000'), item('30', '3500')],
        discount: { kind: 'amount', value: '50000' },
        tax: { label: 'Commercial Tax', rate: '5' },
        shipping: { label: 'Delivery', amount: '' },
      }),
    );
    expect(totals).toMatchObject({
      subtotal: 1315000n,
      discount: 50000n,
      discountPercent: null,
      taxable: 1265000n,
      tax: 63250n,
      total: 1328250n,
    });
    expect(formatMoney(totals.total, 'MMK')).toBe('Ks 1,328,250');
  });

  it('reports invalid fields without throwing', () => {
    const totals = computeTotals(
      invoiceWith({
        items: [item('abc', '10'), item('1', '-5'), item('', '')],
        discount: { kind: 'percent', value: '150' },
        tax: { label: 'Tax', rate: 'x' },
        shipping: { label: 'Fee', amount: '-1' },
      }),
    );
    expect(totals.lines[0]).toMatchObject({
      amount: null,
      quantityError: 'Enter a number for the quantity.',
    });
    expect(totals.lines[1]?.priceError).toBe('The unit price can’t be negative.');
    expect(totals.lines[2]?.amount).toBe(0n);
    expect(totals.errors).toEqual({
      discount: 'A discount can’t exceed 100%.',
      tax: 'Enter a number for the tax rate.',
      shipping: 'The amount can’t be negative.',
    });
    expect(totals.hasErrors).toBe(true);

    const tooMuch = computeTotals(
      invoiceWith({ items: [item('1', '100')], discount: { kind: 'amount', value: '101' } }),
    );
    expect(tooMuch.errors.discount).toBe('The discount is larger than the subtotal.');
    expect(tooMuch.total).toBe(100n);
  });

  it('computes the sample invoice', () => {
    const totals = computeTotals(sampleInvoice(TODAY, createId));
    // 850,000 + 360,000 + 105,000 = 1,315,000; −5% = 65,750; +5% tax = 62,462.5→62,463; +10,000
    expect(totals).toMatchObject({
      subtotal: 1315000n,
      discount: 65750n,
      tax: 62463n,
      total: 1321713n,
    });
  });
});

describe('dates', () => {
  it('defaults to today and a due date 14 days later', () => {
    const invoice = createInvoice(TODAY, createId);
    expect(invoice.issueDate).toBe('2026-11-29');
    expect(invoice.dueDate).toBe('2026-12-13');
    expect(invoice.number).toBe('INV-2026-001');
  });

  it('validates, adds days across months and formats without time-zone shifts', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08');
    expect(addDays('2028-02-20', 10)).toBe('2028-03-01');
    expect(formatDisplayDate('2026-11-29')).toBe('29 Nov 2026');
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('0099-01-01')).toBe(false);
    expect(isIsoDate('29/11/2026')).toBe(false);
    expect(formatDisplayDate('')).toBe('');
  });
});

describe('drafts', () => {
  const sample = sampleInvoice(TODAY, createId);
  const logo = { type: 'image/png' as const, base64: 'iVBORw0KGgo=' };

  it('round-trips an invoice and logo, regenerating item ids', () => {
    const result = parseDraft(serializeDraft(sample, logo), createId);
    if (!result.ok) throw new Error(result.errors.join('\n'));
    expect(result.logo).toEqual(logo);
    expect(result.invoice).toEqual({
      ...sample,
      items: sample.items.map((entry, index) => ({
        ...entry,
        id: result.invoice.items[index]?.id,
      })),
    });
    expect(result.invoice.items[0]?.id).not.toBe(sample.items[0]?.id);
  });

  const mutate = (change: (draft: Record<string, unknown>) => void) => {
    const draft = JSON.parse(serializeDraft(sample, null)) as Record<string, unknown>;
    change(draft);
    return parseDraft(JSON.stringify(draft), createId);
  };
  const invoiceOf = (draft: Record<string, unknown>) => draft.invoice as Record<string, unknown>;

  it('rejects invalid JSON, other files and other versions', () => {
    expect(parseDraft('{oops', createId)).toEqual({
      ok: false,
      errors: ['The file is not valid JSON.'],
    });
    expect(parseDraft('{"hello":1}', createId).ok).toBe(false);
    expect(mutate((d) => (d.format = 'something-else'))).toEqual({
      ok: false,
      errors: ['This is not an Invoice Maker draft.'],
    });
    expect(mutate((d) => (d.version = 2))).toEqual({
      ok: false,
      errors: ['Unsupported draft version (expected 1).'],
    });
  });

  it('rejects unknown fields, wrong types, bad enums, numbers and dates', () => {
    const result = mutate((d) => {
      const inv = invoiceOf(d);
      inv.extra = true;
      inv.currency = 'BTC';
      inv.type = 'memo';
      inv.issueDate = '2026-13-01';
      inv.notes = 42;
      (inv.items as Record<string, unknown>[])[0] = {
        description: 'x',
        quantity: 'two',
        unitPrice: '1',
      };
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toEqual(
      expect.arrayContaining([
        'invoice.extra: is not a known field',
        'invoice.currency: is not a supported currency',
        'invoice.type: must be one of invoice, receipt, quotation',
        'invoice.issueDate: must be a date (YYYY-MM-DD)',
        'invoice.notes: must be text',
        'invoice.items[0].quantity: must be a number',
      ]),
    );
  });

  it('enforces limits and logo rules', () => {
    const many = mutate((d) => {
      invoiceOf(d).items = Array.from({ length: MAX_ITEMS + 1 }, () => ({
        description: '',
        quantity: '1',
        unitPrice: '1',
      }));
    });
    expect(many.ok).toBe(false);

    const long = mutate((d) => {
      invoiceOf(d).number = 'x'.repeat(201);
    });
    expect(long).toEqual({ ok: false, errors: ['invoice.number: must be at most 200 characters'] });

    const svg = mutate((d) => {
      d.logo = { type: 'image/svg+xml', base64: 'PHN2Zz4=' };
    });
    expect(svg.ok).toBe(false);

    const garbage = mutate((d) => {
      d.logo = { type: 'image/png', base64: 'not base64!' };
    });
    expect(garbage).toEqual({ ok: false, errors: ['logo.base64: must be Base64'] });
  });
});

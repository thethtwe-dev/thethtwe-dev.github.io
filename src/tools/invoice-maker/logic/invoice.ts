import {
  compare,
  dec,
  div,
  isNegative,
  mul,
  parseDecimal,
  type Rational,
  rational,
} from '@/utils/rational';

import { addDays, toIsoDate } from './dates';
import { CURRENCIES, type CurrencyCode, toMinorUnits } from './money';

export type DocumentType = 'invoice' | 'receipt' | 'quotation';
export type DiscountKind = 'percent' | 'amount';

export const DOCUMENT_TYPES: Readonly<
  Record<DocumentType, { label: string; numberPrefix: string; secondDate: string | null }>
> = {
  invoice: { label: 'Invoice', numberPrefix: 'INV', secondDate: 'Due date' },
  receipt: { label: 'Receipt', numberPrefix: 'RCT', secondDate: null },
  quotation: { label: 'Quotation', numberPrefix: 'QUO', secondDate: 'Valid until' },
};

export interface Party {
  name: string;
  address: string;
  contact: string;
}

export interface LineItem {
  id: string;
  description: string;
  /** Decimal strings as typed, so editing never loses what the user wrote. */
  quantity: string;
  unitPrice: string;
}

export interface InvoiceData {
  type: DocumentType;
  number: string;
  issueDate: string;
  dueDate: string;
  currency: CurrencyCode;
  from: Party;
  billTo: Party;
  items: LineItem[];
  discount: { kind: DiscountKind; value: string };
  tax: { label: string; rate: string };
  shipping: { label: string; amount: string };
  notes: string;
}

const emptyParty = (): Party => ({ name: '', address: '', contact: '' });

export function emptyItem(id: string): LineItem {
  return { id, description: '', quantity: '1', unitPrice: '' };
}

/** A blank document dated `today`, due in 14 days. Call from a state initialiser or handler. */
export function createInvoice(today: Date, createId: () => string): InvoiceData {
  const issueDate = toIsoDate(today);
  return {
    type: 'invoice',
    number: `INV-${String(today.getFullYear())}-001`,
    issueDate,
    dueDate: addDays(issueDate, 14),
    currency: 'MMK',
    from: emptyParty(),
    billTo: emptyParty(),
    items: [emptyItem(createId())],
    discount: { kind: 'percent', value: '' },
    tax: { label: 'Commercial Tax', rate: '' },
    shipping: { label: 'Delivery', amount: '' },
    notes: '',
  };
}

export function sampleInvoice(today: Date, createId: () => string): InvoiceData {
  const blank = createInvoice(today, createId);
  return {
    ...blank,
    from: {
      name: 'Shwe Studio Design Co.',
      address: 'No. 42, Bogyoke Aung San Road\nPabedan Township, Yangon',
      contact: 'hello@shwestudio.example · 09 123 456 789',
    },
    billTo: {
      name: 'Golden Lotus Tea House',
      address: '15 Inya Road, Kamayut Township\nYangon',
      contact: 'accounts@goldenlotus.example',
    },
    items: [
      {
        id: createId(),
        description: 'Logo and brand identity design',
        quantity: '1',
        unitPrice: '850000',
      },
      {
        id: createId(),
        description: 'Menu design (bilingual, 8 pages)',
        quantity: '8',
        unitPrice: '45000',
      },
      {
        id: createId(),
        description: 'Printed menus, laminated A4',
        quantity: '30',
        unitPrice: '3500',
      },
    ],
    discount: { kind: 'percent', value: '5' },
    tax: { label: 'Commercial Tax', rate: '5' },
    shipping: { label: 'Delivery', amount: '10000' },
    notes:
      'Payment within 14 days by KBZPay or bank transfer.\nKBZ Bank · Account 01234567890123 · Shwe Studio Design Co.\nThank you for your business!',
  };
}

/* ---------------------------------------------------------------------------- totals */

export interface LineTotal {
  id: string;
  /** Minor units; null when the quantity or price is invalid. */
  amount: bigint | null;
  quantityError: string | null;
  priceError: string | null;
}

export interface Totals {
  lines: LineTotal[];
  subtotal: bigint;
  discount: bigint;
  /** e.g. 5 for "5%", or null for a fixed discount. */
  discountPercent: string | null;
  taxable: bigint;
  tax: bigint;
  shipping: bigint;
  total: bigint;
  errors: {
    discount: string | null;
    tax: string | null;
    shipping: string | null;
  };
  /** True when any field is invalid: the sheet still renders, but totals may be incomplete. */
  hasErrors: boolean;
}

const HUNDRED = dec('100');

/** Parse a non-negative decimal field; blank counts as zero. */
function nonNegative(text: string, what: string): { value: Rational; error: string | null } {
  if (text.trim() === '') return { value: dec('0'), error: null };
  const value = parseDecimal(text);
  if (!value) return { value: dec('0'), error: `Enter a number for the ${what}.` };
  if (isNegative(value)) return { value: dec('0'), error: `The ${what} can’t be negative.` };
  return { value, error: null };
}

/**
 * Exact totals in minor units. Each line is rounded to the currency's minor unit, then summed;
 * discount and tax are each rounded once (half away from zero). Tax applies after discount.
 */
export function computeTotals(invoice: InvoiceData): Totals {
  const { decimals } = CURRENCIES[invoice.currency];
  /** Major-unit amount → rounded minor units. */
  const toMinor = (value: Rational) => toMinorUnits(value, decimals);
  /** Percentage of an amount already in minor units, rounded to whole minor units. */
  const percentOf = (minor: bigint, percent: Rational) =>
    toMinorUnits(div(mul(rational(minor), percent), HUNDRED), 0);

  const lines = invoice.items.map((item): LineTotal => {
    const quantity = nonNegative(item.quantity, 'quantity');
    const price = nonNegative(item.unitPrice, 'unit price');
    const valid = quantity.error === null && price.error === null;
    return {
      id: item.id,
      amount: valid ? toMinor(mul(quantity.value, price.value)) : null,
      quantityError: quantity.error,
      priceError: price.error,
    };
  });
  const subtotal = lines.reduce((sum, line) => sum + (line.amount ?? 0n), 0n);

  const discountInput = nonNegative(invoice.discount.value, 'discount');
  let discountError = discountInput.error;
  let discount = 0n;
  let discountPercent: string | null = null;
  if (discountError === null) {
    if (invoice.discount.kind === 'percent') {
      if (compare(discountInput.value, HUNDRED) > 0)
        discountError = 'A discount can’t exceed 100%.';
      else {
        discount = percentOf(subtotal, discountInput.value);
        discountPercent = invoice.discount.value.trim() || null;
      }
    } else {
      discount = toMinor(discountInput.value);
      if (discount > subtotal) {
        discountError = 'The discount is larger than the subtotal.';
        discount = 0n;
      }
    }
  }
  const taxable = subtotal - discount;

  const rate = nonNegative(invoice.tax.rate, 'tax rate');
  let taxError = rate.error;
  let tax = 0n;
  if (taxError === null) {
    if (compare(rate.value, HUNDRED) > 0) taxError = 'A tax rate can’t exceed 100%.';
    else tax = percentOf(taxable, rate.value);
  }

  const shippingInput = nonNegative(invoice.shipping.amount, 'amount');
  const shipping = shippingInput.error === null ? toMinor(shippingInput.value) : 0n;

  const errors = { discount: discountError, tax: taxError, shipping: shippingInput.error };
  return {
    lines,
    subtotal,
    discount,
    discountPercent,
    taxable,
    tax,
    shipping,
    total: taxable + tax + shipping,
    errors,
    hasErrors:
      lines.some((line) => line.amount === null) ||
      Object.values(errors).some((error) => error !== null),
  };
}

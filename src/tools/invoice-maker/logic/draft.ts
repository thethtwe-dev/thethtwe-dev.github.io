import { parseDecimal } from '@/utils/rational';

import { isIsoDate } from './dates';
import {
  DOCUMENT_TYPES,
  type DiscountKind,
  type DocumentType,
  type InvoiceData,
  type LineItem,
  type Party,
} from './invoice';
import { isCurrencyCode } from './money';

/**
 * Invoice drafts as JSON files the user exports and re-imports. Import is strictly validated:
 * exact keys and types, length limits, real dates and numbers, known enums — anything else is
 * rejected with a list of problems, never partially applied.
 */

export const DRAFT_FORMAT = 'thethtwe-tools/invoice-draft';
export const DRAFT_VERSION = 1;
export const MAX_DRAFT_BYTES = 5 * 1024 ** 2;
export const MAX_ITEMS = 200;
export const MAX_LOGO_BYTES = 2 * 1024 ** 2;
export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type LogoType = (typeof LOGO_TYPES)[number];

const LIMITS = { short: 200, medium: 1000, long: 5000 } as const;

export interface DraftLogo {
  type: LogoType;
  /** Base64 of the image bytes. */
  base64: string;
}

export function serializeDraft(invoice: InvoiceData, logo: DraftLogo | null): string {
  const draft = {
    format: DRAFT_FORMAT,
    version: DRAFT_VERSION,
    invoice: {
      ...invoice,
      // Item ids are an editor detail; they are regenerated on import.
      items: invoice.items.map(({ description, quantity, unitPrice }) => ({
        description,
        quantity,
        unitPrice,
      })),
    },
    logo,
  };
  return `${JSON.stringify(draft, null, 2)}\n`;
}

export type DraftResult =
  { ok: true; invoice: InvoiceData; logo: DraftLogo | null } | { ok: false; errors: string[] };

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

class Validator {
  readonly errors: string[] = [];

  fail(path: string, message: string): void {
    if (this.errors.length < 20) this.errors.push(`${path}: ${message}`);
  }

  object(value: unknown, path: string, keys: readonly string[]): Json | null {
    if (!isObject(value)) {
      this.fail(path, 'must be an object');
      return null;
    }
    for (const key of Object.keys(value)) {
      if (!keys.includes(key)) this.fail(`${path}.${key}`, 'is not a known field');
    }
    for (const key of keys) {
      if (!(key in value)) this.fail(`${path}.${key}`, 'is missing');
    }
    return value;
  }

  string(value: unknown, path: string, max: number): string {
    if (typeof value !== 'string') {
      this.fail(path, 'must be text');
      return '';
    }
    if (value.length > max) this.fail(path, `must be at most ${String(max)} characters`);
    return value;
  }

  number(value: unknown, path: string): string {
    const text = this.string(value, path, 40);
    if (text.trim() !== '' && parseDecimal(text) === null) this.fail(path, 'must be a number');
    return text;
  }

  date(value: unknown, path: string): string {
    const text = this.string(value, path, 10);
    if (text !== '' && !isIsoDate(text)) this.fail(path, 'must be a date (YYYY-MM-DD)');
    return text;
  }

  oneOf<T extends string>(value: unknown, path: string, options: readonly T[]): T | null {
    if (typeof value === 'string' && (options as readonly string[]).includes(value)) {
      return value as T;
    }
    this.fail(path, `must be one of ${options.join(', ')}`);
    return null;
  }

  party(value: unknown, path: string): Party {
    const party = this.object(value, path, ['name', 'address', 'contact']);
    return {
      name: this.string(party?.name, `${path}.name`, LIMITS.short),
      address: this.string(party?.address, `${path}.address`, LIMITS.medium),
      contact: this.string(party?.contact, `${path}.contact`, LIMITS.short),
    };
  }
}

const INVOICE_KEYS = [
  'type',
  'number',
  'issueDate',
  'dueDate',
  'currency',
  'from',
  'billTo',
  'items',
  'discount',
  'tax',
  'shipping',
  'notes',
] as const;

export function parseDraft(text: string, createId: () => string): DraftResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['The file is not valid JSON.'] };
  }

  const v = new Validator();
  const root = v.object(data, 'draft', ['format', 'version', 'invoice', 'logo']);
  if (!root) return { ok: false, errors: v.errors };
  if (root.format !== DRAFT_FORMAT) {
    return { ok: false, errors: ['This is not an Invoice Maker draft.'] };
  }
  if (root.version !== DRAFT_VERSION) {
    return {
      ok: false,
      errors: [`Unsupported draft version (expected ${String(DRAFT_VERSION)}).`],
    };
  }

  const raw = v.object(root.invoice, 'invoice', INVOICE_KEYS);
  if (!raw) return { ok: false, errors: v.errors };

  const type = v.oneOf<DocumentType>(
    raw.type,
    'invoice.type',
    Object.keys(DOCUMENT_TYPES) as DocumentType[],
  );
  const currency = isCurrencyCode(raw.currency) ? raw.currency : null;
  if (!currency) v.fail('invoice.currency', 'is not a supported currency');

  const items: LineItem[] = [];
  if (!Array.isArray(raw.items)) v.fail('invoice.items', 'must be a list');
  else if (raw.items.length > MAX_ITEMS)
    v.fail('invoice.items', `can have at most ${String(MAX_ITEMS)} items`);
  else {
    raw.items.forEach((entry: unknown, index) => {
      const path = `invoice.items[${String(index)}]`;
      const item = v.object(entry, path, ['description', 'quantity', 'unitPrice']);
      items.push({
        id: createId(),
        description: v.string(item?.description, `${path}.description`, LIMITS.medium),
        quantity: v.number(item?.quantity, `${path}.quantity`),
        unitPrice: v.number(item?.unitPrice, `${path}.unitPrice`),
      });
    });
  }

  const discount = v.object(raw.discount, 'invoice.discount', ['kind', 'value']);
  const tax = v.object(raw.tax, 'invoice.tax', ['label', 'rate']);
  const shipping = v.object(raw.shipping, 'invoice.shipping', ['label', 'amount']);
  const invoice = {
    number: v.string(raw.number, 'invoice.number', LIMITS.short),
    issueDate: v.date(raw.issueDate, 'invoice.issueDate'),
    dueDate: v.date(raw.dueDate, 'invoice.dueDate'),
    from: v.party(raw.from, 'invoice.from'),
    billTo: v.party(raw.billTo, 'invoice.billTo'),
    discountKind: v.oneOf<DiscountKind>(discount?.kind, 'invoice.discount.kind', [
      'percent',
      'amount',
    ]),
    discountValue: v.number(discount?.value, 'invoice.discount.value'),
    taxLabel: v.string(tax?.label, 'invoice.tax.label', LIMITS.short),
    taxRate: v.number(tax?.rate, 'invoice.tax.rate'),
    shippingLabel: v.string(shipping?.label, 'invoice.shipping.label', LIMITS.short),
    shippingAmount: v.number(shipping?.amount, 'invoice.shipping.amount'),
    notes: v.string(raw.notes, 'invoice.notes', LIMITS.long),
  };

  let logo: DraftLogo | null = null;
  if (root.logo !== null) {
    const rawLogo = v.object(root.logo, 'logo', ['type', 'base64']);
    const logoType = v.oneOf<LogoType>(rawLogo?.type, 'logo.type', LOGO_TYPES);
    const base64 = v.string(rawLogo?.base64, 'logo.base64', Math.ceil(MAX_LOGO_BYTES / 3) * 4);
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64) || base64.length % 4 !== 0) {
      v.fail('logo.base64', 'must be Base64');
    }
    if (logoType) logo = { type: logoType, base64 };
  }

  if (v.errors.length > 0 || !type || !currency || !invoice.discountKind) {
    return { ok: false, errors: v.errors.length > 0 ? v.errors : ['The draft is incomplete.'] };
  }
  return {
    ok: true,
    logo,
    invoice: {
      type,
      number: invoice.number,
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      currency,
      from: invoice.from,
      billTo: invoice.billTo,
      items,
      discount: { kind: invoice.discountKind, value: invoice.discountValue },
      tax: { label: invoice.taxLabel, rate: invoice.taxRate },
      shipping: { label: invoice.shippingLabel, amount: invoice.shippingAmount },
      notes: invoice.notes,
    },
  };
}

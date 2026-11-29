import type { Option } from '@/components/ui/OptionGroup';

import { DOCUMENT_TYPES, type DiscountKind, type DocumentType } from '../logic/invoice';
import { CURRENCIES, CURRENCY_CODES } from '../logic/money';

export const DOCUMENT_TYPE_OPTIONS: readonly Option<DocumentType>[] = (
  Object.keys(DOCUMENT_TYPES) as DocumentType[]
).map((type) => ({ value: type, label: DOCUMENT_TYPES[type].label }));

export const CURRENCY_OPTIONS = CURRENCY_CODES.map((code) => ({
  value: code,
  label: CURRENCIES[code].label,
}));

export const DISCOUNT_KIND_OPTIONS: readonly Option<DiscountKind>[] = [
  { value: 'percent', label: '%' },
  { value: 'amount', label: 'Amount' },
];

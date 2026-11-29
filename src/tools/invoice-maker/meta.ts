import { ReceiptText } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const invoiceMakerTool = {
  slug: 'invoice-maker',
  name: 'Invoice Maker',
  description:
    'Create invoices, receipts and quotations with exact totals in MMK, USD and more, then print or save as PDF.',
  category: 'files',
  icon: ReceiptText,
  keywords: [
    'invoice',
    'receipt',
    'quotation',
    'billing',
    'pdf',
    'print',
    'freelance',
    'mmk',
    'business',
  ],
  status: 'new',
  load: () => import('./InvoiceMaker'),
} as const satisfies ToolDefinition;

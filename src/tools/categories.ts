import {
  ArrowLeftRight,
  Binary,
  Braces,
  Calculator,
  Dices,
  FolderOpen,
  ShieldCheck,
  Type,
} from 'lucide-react';

import type { ToolCategory, ToolCategoryMeta } from './types';

/**
 * Category metadata. Insertion order is display order.
 * `Record<ToolCategory, …>` makes the compiler reject a missing category.
 */
export const TOOL_CATEGORIES: Readonly<Record<ToolCategory, ToolCategoryMeta>> = {
  generators: {
    id: 'generators',
    label: 'Generators',
    description: 'Passwords, UUIDs, tokens and other secure random values.',
    icon: Dices,
  },
  security: {
    id: 'security',
    label: 'Security',
    description: 'Hashing, checksums and key utilities built on the Web Crypto API.',
    icon: ShieldCheck,
  },
  encoding: {
    id: 'encoding',
    label: 'Encoding',
    description: 'Base64, URL, HTML entities, JWT decoding and more.',
    icon: Binary,
  },
  formatting: {
    id: 'formatting',
    label: 'Formatting',
    description: 'Pretty-print, minify and validate JSON and other structured data.',
    icon: Braces,
  },
  converters: {
    id: 'converters',
    label: 'Converters',
    description: 'Timestamps, number bases, colours and units.',
    icon: ArrowLeftRight,
  },
  text: {
    id: 'text',
    label: 'Text',
    description: 'Case conversion, counting, diffing and regex helpers.',
    icon: Type,
  },
  files: {
    id: 'files',
    label: 'Files & Media',
    description: 'Compress images, merge or split PDFs and convert files locally.',
    icon: FolderOpen,
  },
  calculators: {
    id: 'calculators',
    label: 'Calculators',
    description: 'Percentages and everyday math with exact decimal arithmetic.',
    icon: Calculator,
  },
};

/** Categories in display order. */
export const TOOL_CATEGORY_LIST: readonly ToolCategoryMeta[] = Object.values(TOOL_CATEGORIES);

export function isToolCategory(value: unknown): value is ToolCategory {
  return typeof value === 'string' && Object.hasOwn(TOOL_CATEGORIES, value);
}

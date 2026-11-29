import { FileStack } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const pdfStudioTool = {
  slug: 'pdf-studio',
  name: 'PDF Studio',
  description:
    'Merge PDFs, extract, remove or rotate pages, and turn images into a PDF. Files never leave your device.',
  category: 'files',
  icon: FileStack,
  keywords: ['pdf', 'merge', 'split', 'extract', 'rotate', 'images to pdf', 'combine', 'document'],
  status: 'new',
  load: () => import('./PdfStudio'),
} as const satisfies ToolDefinition;

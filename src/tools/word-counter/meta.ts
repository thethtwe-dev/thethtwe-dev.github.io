import { WholeWord } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const wordCounterTool = {
  slug: 'word-counter',
  name: 'Word Counter & Text Cleaner',
  description:
    'Count words, characters and reading time, then clean up text: trim, dedupe, sort, strip HTML or change case.',
  category: 'text',
  icon: WholeWord,
  keywords: [
    'word count',
    'character count',
    'reading time',
    'text cleaner',
    'case converter',
    'remove duplicates',
    'sort lines',
    'strip html',
  ],
  status: 'new',
  load: () => import('./WordCounter'),
} as const satisfies ToolDefinition;

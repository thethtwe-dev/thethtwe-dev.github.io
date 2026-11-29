import { GitCompareArrows } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const textDiffTool = {
  slug: 'text-diff',
  name: 'Text Diff',
  description:
    'Compare two texts line by line with word-level highlights, and export a unified .patch.',
  category: 'text',
  icon: GitCompareArrows,
  keywords: ['diff', 'compare', 'text', 'patch', 'unified', 'merge', 'changes', 'lines'],
  status: 'new',
  load: () => import('./TextDiff'),
} as const satisfies ToolDefinition;

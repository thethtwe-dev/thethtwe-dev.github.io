import { NotebookPen } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const notepadTool = {
  slug: 'notepad',
  name: 'Notepad',
  description:
    'A fast plain-text notepad with tabs, find & replace and real file open/save. Notes auto-save in this browser only.',
  category: 'text',
  icon: NotebookPen,
  keywords: [
    'notepad',
    'notes',
    'scratchpad',
    'plain text',
    'editor',
    'mac',
    'txt',
    'markdown',
    'find',
    'replace',
    'memo',
  ],
  status: 'new',
  load: () => import('./Notepad'),
} as const satisfies ToolDefinition;

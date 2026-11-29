import { Regex } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const regexTesterTool = {
  slug: 'regex-tester',
  name: 'Regex Tester',
  description:
    'Test JavaScript regular expressions with live highlights, capture groups and replace.',
  category: 'text',
  icon: Regex,
  keywords: [
    'regex',
    'regexp',
    'regular expression',
    'match',
    'replace',
    'groups',
    'pattern',
    'test',
  ],
  status: 'new',
  load: () => import('./RegexTester'),
} as const satisfies ToolDefinition;

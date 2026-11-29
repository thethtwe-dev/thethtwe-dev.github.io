import { Braces } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const jsonStudioTool = {
  slug: 'json-studio',
  name: 'JSON Studio',
  description:
    'Validate, format, minify and sort JSON, and generate Dart (Flutter) or TypeScript models.',
  category: 'formatting',
  icon: Braces,
  keywords: [
    'json',
    'format',
    'prettify',
    'minify',
    'validate',
    'dart',
    'flutter',
    'typescript',
    'model',
    'interface',
  ],
  status: 'new',
  load: () => import('./JsonStudio'),
} as const satisfies ToolDefinition;

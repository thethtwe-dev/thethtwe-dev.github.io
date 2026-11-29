import { Languages } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const zawgyiUnicodeTool = {
  slug: 'zawgyi-unicode',
  name: 'Zawgyi ↔ Unicode',
  description:
    'Detect and convert Burmese text and subtitle files between Zawgyi and Unicode, with accurate ICU-based rules.',
  category: 'converters',
  icon: Languages,
  keywords: [
    'zawgyi',
    'unicode',
    'myanmar',
    'burmese',
    'converter',
    'font',
    'srt',
    'subtitle',
    'rabbit',
  ],
  status: 'new',
  load: () => import('./ZawgyiUnicode'),
} as const satisfies ToolDefinition;

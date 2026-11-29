import { Clock3 } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const timestampConverterTool = {
  slug: 'timestamp-converter',
  name: 'Timestamp Converter',
  description:
    'Convert Unix timestamps and dates across formats and time zones, and diff two instants.',
  category: 'converters',
  icon: Clock3,
  keywords: [
    'unix',
    'epoch',
    'timestamp',
    'date',
    'time',
    'iso',
    'utc',
    'timezone',
    'yangon',
    'converter',
  ],
  status: 'new',
  load: () => import('./TimestampConverter'),
} as const satisfies ToolDefinition;

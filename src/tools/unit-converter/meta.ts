import { Scale } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const unitConverterTool = {
  slug: 'unit-converter',
  name: 'Unit, Gold & Area Converter',
  description:
    'Myanmar gold weights (ကျပ်/ပဲ/ရွေး) and prices, land area and plot sizes, length, weight, temperature and data units.',
  category: 'converters',
  icon: Scale,
  keywords: [
    'unit',
    'converter',
    'myanmar',
    'gold',
    'kyat',
    'pe',
    'yway',
    'gram',
    'acre',
    'sqft',
    'area',
    'viss',
    'length',
    'weight',
    'temperature',
    'data',
  ],
  status: 'new',
  load: () => import('./UnitConverter'),
} as const satisfies ToolDefinition;

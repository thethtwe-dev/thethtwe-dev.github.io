import { Percent } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const percentageCalculatorTool = {
  slug: 'percentage-calculator',
  name: 'Percentage Calculator',
  description:
    'Percent of a number, ratios, increase/decrease, tax or discount, and reverse percentages — exact, with formulas.',
  category: 'calculators',
  icon: Percent,
  keywords: [
    'percentage',
    'percent',
    'discount',
    'tax',
    'markup',
    'margin',
    'change',
    'increase',
    'decrease',
    'reverse',
    'calculator',
  ],
  status: 'new',
  load: () => import('./PercentageCalculator'),
} as const satisfies ToolDefinition;

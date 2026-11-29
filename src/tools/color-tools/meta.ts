import { Palette } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const colorToolsTool = {
  slug: 'color-tools',
  name: 'Color Tools',
  description:
    'Convert HEX, RGB, HSL, OKLCH and Flutter colours, build OKLCH shade scales and harmonies, and check WCAG contrast.',
  category: 'converters',
  icon: Palette,
  keywords: [
    'color',
    'colour',
    'hex',
    'rgb',
    'hsl',
    'oklch',
    'flutter',
    'palette',
    'shades',
    'contrast',
    'wcag',
    'accessibility',
  ],
  status: 'new',
  load: () => import('./ColorTools'),
} as const satisfies ToolDefinition;

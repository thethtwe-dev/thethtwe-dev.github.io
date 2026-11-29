import { ImageDown } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const imageOptimizerTool = {
  slug: 'image-optimizer',
  name: 'Image Optimizer',
  description:
    'Compress, resize and convert images to WebP, JPEG or PNG, and strip EXIF / GPS metadata. Nothing is uploaded.',
  category: 'files',
  icon: ImageDown,
  keywords: [
    'image',
    'compress',
    'resize',
    'convert',
    'webp',
    'jpeg',
    'png',
    'exif',
    'photo',
    'reduce',
  ],
  status: 'new',
  load: () => import('./ImageOptimizer'),
} as const satisfies ToolDefinition;

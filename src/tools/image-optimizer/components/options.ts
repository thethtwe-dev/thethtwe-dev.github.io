import type { Option } from '@/components/ui/OptionGroup';

import { type Background, FORMAT_INFO, type OutputFormat } from '../logic/output';

export const FORMAT_OPTIONS: readonly Option<OutputFormat>[] = (
  ['webp', 'jpeg', 'png'] as const
).map((format) => ({ value: format, label: FORMAT_INFO[format].label }));

export const FORMAT_HINTS: Readonly<Record<OutputFormat, string>> = {
  webp: 'Smallest files, with transparency. Supported by all modern browsers.',
  jpeg: 'Best compatibility for photos. No transparency.',
  png: 'Lossless, with transparency. Best for screenshots and graphics; large for photos.',
};

export const BACKGROUND_OPTIONS: readonly Option<Background>[] = [
  { value: 'white', label: 'White' },
  { value: 'black', label: 'Black' },
];

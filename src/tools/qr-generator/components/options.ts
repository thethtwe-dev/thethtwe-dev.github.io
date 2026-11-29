import type { Option } from '@/components/ui/OptionGroup';

import type { PayloadMode } from '../logic/payload';

export const MODE_OPTIONS: readonly Option<PayloadMode>[] = [
  { value: 'text', label: 'URL / Text' },
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone / SMS' },
];

export const COLOR_PRESETS = [
  { id: 'classic', label: 'Classic', foreground: '#000000', background: '#ffffff' },
  { id: 'slate', label: 'Slate', foreground: '#0f172a', background: '#f8fafc' },
  { id: 'emerald', label: 'Emerald Dark', foreground: '#064e3b', background: '#ecfdf5' },
  { id: 'inverted', label: 'Inverted', foreground: '#ffffff', background: '#111111' },
] as const;

export const PNG_SIZES = [256, 512, 1024, 2048] as const;
export type PngSize = (typeof PNG_SIZES)[number];

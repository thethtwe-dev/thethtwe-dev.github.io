import type { Option } from '@/components/ui/OptionGroup';
import type { EntityEncoding } from '@/utils/entities';

import type { Variant } from '../logic/base64';
import type { UrlMode } from '../logic/url';

export type Direction = 'encode' | 'decode';
export type Source = 'text' | 'file';

/** Longest output shown in a text area; copy and download always use the full value. */
export const MAX_DISPLAY_CHARS = 100_000;

export const DIRECTION_OPTIONS: readonly Option<Direction>[] = [
  { value: 'encode', label: 'Encode' },
  { value: 'decode', label: 'Decode' },
];

export const VARIANT_OPTIONS: readonly Option<Variant>[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'url', label: 'Base64URL' },
];

export const SOURCE_OPTIONS: readonly Option<Source>[] = [
  { value: 'text', label: 'Text' },
  { value: 'file', label: 'File' },
];

export const WRAP_OPTIONS = [
  { value: '0', label: 'No line breaks' },
  { value: '64', label: '64 characters (PEM)' },
  { value: '76', label: '76 characters (MIME)' },
] as const;

export const URL_MODE_OPTIONS: readonly Option<UrlMode>[] = [
  { value: 'component', label: 'Component' },
  { value: 'full', label: 'Full URL' },
];

export const ENTITY_OPTIONS: readonly Option<EntityEncoding>[] = [
  { value: 'minimal', label: 'Minimal' },
  { value: 'non-ascii', label: 'Non-ASCII too' },
];

import type { Option } from '@/components/ui/OptionGroup';

import type { Rotation } from '../engine';
import type { MarginOption, OrientationOption, PageSizeOption } from '../logic/layout';
import type { SplitMode } from '../logic/ranges';

export const SPLIT_MODE_OPTIONS: readonly Option<SplitMode>[] = [
  {
    value: 'extract',
    label: 'Extract selected pages',
    description: 'New PDF with only these pages.',
  },
  {
    value: 'remove',
    label: 'Remove selected pages',
    description: 'Keep everything else.',
  },
];

export const ROTATION_OPTIONS: readonly Option<Rotation>[] = [
  { value: 0, label: '0°' },
  { value: 90, label: '90°' },
  { value: 180, label: '180°' },
  { value: 270, label: '270°' },
];

export const PAGE_SIZE_OPTIONS: readonly Option<PageSizeOption>[] = [
  { value: 'fit', label: 'Fit to image' },
  { value: 'a4', label: 'A4' },
  { value: 'letter', label: 'Letter' },
];

export const ORIENTATION_OPTIONS: readonly Option<OrientationOption>[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'landscape', label: 'Landscape' },
];

export const MARGIN_OPTIONS: readonly Option<MarginOption>[] = [
  { value: 'none', label: 'None' },
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
];

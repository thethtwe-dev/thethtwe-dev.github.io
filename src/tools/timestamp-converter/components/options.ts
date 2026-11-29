import type { Option } from '@/components/ui/OptionGroup';

import type { UnitOverride } from '../logic/parse';

export const UNIT_OPTIONS: readonly Option<UnitOverride>[] = [
  { value: 'auto', label: 'auto' },
  { value: 's', label: 's' },
  { value: 'ms', label: 'ms' },
  { value: 'us', label: 'µs' },
  { value: 'ns', label: 'ns' },
];

export const nowInSeconds = () => String(Math.floor(Date.now() / 1000));

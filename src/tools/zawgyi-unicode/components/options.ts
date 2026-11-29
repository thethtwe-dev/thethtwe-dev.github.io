import type { Option } from '@/components/ui/OptionGroup';

import type { Direction } from '../logic/convert';

export const DIRECTION_OPTIONS: readonly Option<Direction>[] = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'z2u', label: 'Zawgyi → Unicode' },
  { value: 'u2z', label: 'Unicode → Zawgyi' },
];

/** BCP 47 tags: `my` for Unicode Burmese, `my-Qaag` for Zawgyi-encoded Burmese. */
export function langFor(encoding: 'unicode' | 'zawgyi' | 'mixed' | 'none' | null): string {
  return encoding === 'zawgyi' ? 'my-Qaag' : 'my';
}

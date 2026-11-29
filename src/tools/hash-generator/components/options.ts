import type { Option } from '@/components/ui/OptionGroup';

import { OUTPUT_ENCODING_LABELS, OUTPUT_ENCODINGS, type OutputEncoding } from '../logic/output';

export const ENCODING_OPTIONS: readonly Option<OutputEncoding>[] = OUTPUT_ENCODINGS.map(
  (encoding) => ({ value: encoding, label: OUTPUT_ENCODING_LABELS[encoding] }),
);

import { Badge, type BadgeVariant } from '@/components/ui/Badge';

import { describeDetection, type Detection, type Encoding } from '../logic/detect';

const LABELS: Readonly<Record<Encoding, string>> = {
  unicode: 'Unicode',
  zawgyi: 'Zawgyi',
  mixed: 'Mixed',
  none: 'Non-Myanmar / Empty',
};

const VARIANTS: Readonly<Record<Encoding, BadgeVariant>> = {
  unicode: 'accent',
  zawgyi: 'warning',
  mixed: 'danger',
  none: 'outline',
};

export function EncodingBadge({ detection }: { detection: Detection }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs" role="status">
      <span className="text-fg-muted">Detected:</span>
      <Badge variant={VARIANTS[detection.encoding]}>{LABELS[detection.encoding]}</Badge>
      <span className="text-fg-muted">{describeDetection(detection)}</span>
    </div>
  );
}

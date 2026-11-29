import { Slider } from '@/components/ui/Slider';

import { BATCH_SIZE } from '../logic/batch';

export function QuantitySlider({
  value,
  onValueChange,
}: {
  value: number;
  onValueChange: (value: number) => void;
}) {
  return (
    <Slider
      label="Quantity"
      min={BATCH_SIZE.min}
      max={BATCH_SIZE.max}
      value={value}
      onValueChange={onValueChange}
      formatValue={(count) => `× ${count}`}
    />
  );
}

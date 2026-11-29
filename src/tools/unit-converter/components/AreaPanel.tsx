import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextField } from '@/components/ui/TextField';

import { formatValue, plainValue } from '../logic/format';
import { PLOT_PRESETS, plotArea, type PlotUnit } from '../logic/plot';
import { ResultRow } from './Fields';
import { parseField } from './parse';
import { UnitTable } from './UnitTable';

const PLOT_UNIT_OPTIONS = [
  { value: 'ft', label: 'Feet (ပေ)' },
  { value: 'm', label: 'Metres' },
] as const satisfies readonly { value: PlotUnit; label: string }[];

export function AreaPanel() {
  const [width, setWidth] = useState('40');
  const [length, setLength] = useState('60');
  const [unit, setUnit] = useState<PlotUnit>('ft');
  const w = parseField(width);
  const l = parseField(length);
  const area = w.value && l.value ? plotArea(w.value, l.value, unit) : null;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>
            Plot size <span lang="my">(မြေကွက်အကျယ်)</span>
          </CardTitle>
          <CardDescription>Width × length → area. Tap a common plot size to start.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {PLOT_PRESETS.map((preset) => (
              <Button
                key={`${String(preset.width)}x${String(preset.length)}`}
                size="sm"
                variant="outline"
                className="font-mono"
                onClick={() => {
                  setWidth(String(preset.width));
                  setLength(String(preset.length));
                  setUnit('ft');
                }}
              >
                {preset.width} × {preset.length} ft
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <TextField
              label="Width"
              inputMode="decimal"
              value={width}
              error={w.error}
              onChange={(event) => {
                setWidth(event.currentTarget.value);
              }}
            />
            <TextField
              label="Length"
              inputMode="decimal"
              value={length}
              error={l.error}
              onChange={(event) => {
                setLength(event.currentTarget.value);
              }}
            />
            <OptionGroup<PlotUnit>
              legend="Unit"
              options={PLOT_UNIT_OPTIONS}
              value={unit}
              onValueChange={setUnit}
              className="col-span-2 sm:col-span-1"
            />
          </div>
          <dl className="flex flex-col">
            <ResultRow
              label="Square feet (sq ft)"
              myanmar="ပေပတ်လည်"
              value={area ? formatValue(area.squareFeet) : '—'}
              copyValue={area ? plainValue(area.squareFeet) : ''}
              copyLabel="Copy area in square feet"
              highlighted
            />
            <ResultRow
              label="Square metres (m²)"
              value={area ? formatValue(area.squareMetres) : '—'}
              copyValue={area ? plainValue(area.squareMetres) : ''}
              copyLabel="Copy area in square metres"
            />
            <ResultRow
              label="Acres"
              myanmar="ဧက"
              value={area ? formatValue(area.acres) : '—'}
              copyValue={area ? plainValue(area.acres) : ''}
              copyLabel="Copy area in acres"
            />
          </dl>
        </CardContent>
      </Card>

      <UnitTable category="area" defaultUnit="sqft" defaultValue="2400" />
    </div>
  );
}

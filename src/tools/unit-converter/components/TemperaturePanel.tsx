import { useState } from 'react';

import { Card, CardContent } from '@/components/ui/Card';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';

import { formatValue, plainValue } from '../logic/format';
import { isNegative } from '@/utils/rational';
import { fromKelvin, TEMPERATURE_UNITS, type TemperatureUnit, toKelvin } from '../logic/units';
import { ResultRow } from './Fields';
import { parseField } from './parse';

export function TemperaturePanel() {
  const [valueText, setValueText] = useState('30');
  const [from, setFrom] = useState<TemperatureUnit>('C');
  const parsed = parseField(valueText, { allowNegative: true });
  const kelvin = parsed.value ? toKelvin(parsed.value, from) : null;
  const belowAbsoluteZero = kelvin !== null && isNegative(kelvin);
  const error =
    parsed.error ??
    (belowAbsoluteZero ? 'Below absolute zero (−273.15 °C = −459.67 °F = 0 K).' : null);

  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Temperature"
            inputMode="decimal"
            value={valueText}
            error={error}
            onChange={(event) => {
              setValueText(event.currentTarget.value);
            }}
          />
          <SelectField
            label="From unit"
            value={from}
            options={TEMPERATURE_UNITS.map((unit) => ({
              value: unit.id,
              label: `${unit.name} (${unit.symbol})`,
            }))}
            onChange={(event) => {
              const next = TEMPERATURE_UNITS.find((unit) => unit.id === event.currentTarget.value);
              if (next) setFrom(next.id);
            }}
          />
        </div>
        <dl className="flex flex-col">
          {TEMPERATURE_UNITS.map((unit) => {
            const value = kelvin && !belowAbsoluteZero ? fromKelvin(kelvin, unit.id) : null;
            return (
              <ResultRow
                key={unit.id}
                label={`${unit.name} (${unit.symbol})`}
                value={value ? `${formatValue(value)} ${unit.symbol}` : '—'}
                copyValue={value ? plainValue(value) : ''}
                copyLabel={`Copy value in ${unit.symbol}`}
                highlighted={unit.id === from}
              />
            );
          })}
        </dl>
        <p className="text-xs text-fg-muted">
          Exact formulas: °F = °C × 9/5 + 32 · K = °C + 273.15.
        </p>
      </CardContent>
    </Card>
  );
}

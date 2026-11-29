import { useState } from 'react';

import { Card, CardContent } from '@/components/ui/Card';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';

import { formatValue, plainValue } from '../logic/format';
import { convert, type UnitCategory, type UnitDef, UNITS } from '../logic/units';
import { ResultRow } from './Fields';
import { parseField } from './parse';

interface UnitTableProps {
  category: UnitCategory;
  defaultUnit: string;
  defaultValue: string;
  /** Optional headed groups of units (e.g. decimal vs binary data units). */
  groups?: readonly { title: string; description: string; units: readonly UnitDef[] }[];
}

const optionLabel = (unit: UnitDef) =>
  `${unit.name} (${unit.symbol})${unit.myanmar ? ` · ${unit.myanmar}` : ''}`;

/** Enter one value in any unit and see it in every other unit of the category. */
export function UnitTable({ category, defaultUnit, defaultValue, groups }: UnitTableProps) {
  const units = UNITS[category];
  const [valueText, setValueText] = useState(defaultValue);
  const [fromId, setFromId] = useState(defaultUnit);
  const from = units.find((unit) => unit.id === fromId) ?? units[0];
  const parsed = parseField(valueText);
  const sections = groups ?? [{ title: '', description: '', units }];

  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <TextField
            label="Value"
            inputMode="decimal"
            value={valueText}
            error={parsed.error}
            onChange={(event) => {
              setValueText(event.currentTarget.value);
            }}
          />
          <SelectField
            label="From unit"
            value={from?.id}
            options={units.map((unit) => ({ value: unit.id, label: optionLabel(unit) }))}
            onChange={(event) => {
              setFromId(event.currentTarget.value);
            }}
          />
        </div>
        {sections.map((section) => (
          <section key={section.title || 'all'} className="flex flex-col gap-1">
            {section.title !== '' && (
              <>
                <h3 className="text-sm font-semibold text-fg">{section.title}</h3>
                <p className="mb-1 text-xs text-fg-muted">{section.description}</p>
              </>
            )}
            <dl className="flex flex-col">
              {section.units.map((unit) => {
                const value = parsed.value && from ? convert(parsed.value, from, unit) : null;
                return (
                  <ResultRow
                    key={unit.id}
                    label={`${unit.name} (${unit.symbol})`}
                    myanmar={unit.myanmar}
                    value={value ? formatValue(value) : '—'}
                    copyValue={value ? plainValue(value) : ''}
                    copyLabel={`Copy value in ${unit.symbol}`}
                    highlighted={unit.id === from?.id}
                  />
                );
              })}
            </dl>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

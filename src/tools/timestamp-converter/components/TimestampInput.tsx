import { Clock } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextField } from '@/components/ui/TextField';

import { describeFormat, type ParseResult, type UnitOverride } from '../logic/parse';
import { nowInSeconds, UNIT_OPTIONS } from './options';

interface TimestampInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  override: UnitOverride;
  onOverrideChange: (override: UnitOverride) => void;
  result: ParseResult;
}

const looksNumeric = (value: string) => /^[+-]?[\d_\s]+(\.\d+)?$/.test(value.trim());

/** Smart timestamp field: auto-detects the format, with a unit override for numbers. */
export function TimestampInput({
  label,
  value,
  onChange,
  override,
  onOverrideChange,
  result,
}: TimestampInputProps) {
  const ambiguous = result.ok && result.format.kind === 'unix' && result.format.ambiguous;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <TextField
          label={label}
          className="min-w-0 flex-1"
          placeholder="1795953600 · 2026-11-29T12:00:00Z · Sun, 29 Nov 2026 12:00:00 +0000"
          value={value}
          error={!result.ok && result.error ? result.error : null}
          hint={
            result.ok
              ? describeFormat(result.format)
              : 'Unix s/ms/µs/ns, ISO 8601 or a date string.'
          }
          onChange={(event) => {
            onChange(event.currentTarget.value);
          }}
        />
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => {
            onChange(nowInSeconds());
            onOverrideChange('auto');
          }}
        >
          <Clock aria-hidden="true" />
          Now
        </Button>
      </div>
      {looksNumeric(value) && (
        <OptionGroup
          legend="Unit"
          mono
          options={UNIT_OPTIONS}
          value={override}
          onValueChange={onOverrideChange}
        />
      )}
      {ambiguous && (
        <p className="text-xs text-warning">
          Small number, read as seconds. Pick a unit if you meant milliseconds or finer.
        </p>
      )}
    </div>
  );
}

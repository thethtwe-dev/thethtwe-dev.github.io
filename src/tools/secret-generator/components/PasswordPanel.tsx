import { Slider } from '@/components/ui/Slider';
import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';

import { useGenerator } from '../hooks/useGenerator';
import { useRegenerateShortcut } from '../hooks/useRegenerateShortcut';
import { entropyBits } from '../logic/entropy';
import { toCodePoints } from '../logic/random';
import {
  AMBIGUOUS_CHARACTERS,
  CHARSET_KEYS,
  CHARSETS,
  type CharsetKey,
  DEFAULT_PASSWORD_OPTIONS,
  generatePasswords,
  PASSWORD_LENGTH,
  planCharsets,
} from '../logic/password';
import type { PanelProps } from '../types';
import { EntropyMeter } from './EntropyMeter';
import { GeneratorLayout } from './GeneratorLayout';
import { OutputCard } from './OutputCard';
import { QuantitySlider } from './QuantitySlider';

const CHARSET_LABELS: Readonly<Record<CharsetKey, string>> = {
  uppercase: 'Uppercase',
  lowercase: 'Lowercase',
  numbers: 'Numbers',
  symbols: 'Symbols',
};

const CHARSET_SAMPLES: Readonly<Record<CharsetKey, string>> = {
  uppercase: 'A-Z',
  lowercase: 'a-z',
  numbers: '0-9',
  symbols: CHARSETS.symbols,
};

export function PasswordPanel({ active, onRecord }: PanelProps) {
  const generator = useGenerator(DEFAULT_PASSWORD_OPTIONS, generatePasswords);
  const { options } = generator;
  const plan = planCharsets(options);
  const bits = entropyBits(plan.pool.length, options.length);
  const enabledCount = CHARSET_KEYS.filter((key) => options.charsets[key]).length;
  const error =
    plan.pool.length === 0
      ? 'No characters left — your exclusions remove every character from the enabled sets.'
      : null;

  function regenerate() {
    const values = generator.regenerate();
    if (values.length > 0) onRecord('Password', values);
  }
  useRegenerateShortcut(active, regenerate);

  function setCharset(key: CharsetKey, enabled: boolean) {
    generator.setOptions({ charsets: { ...options.charsets, [key]: enabled } });
  }

  return (
    <GeneratorLayout
      output={
        <OutputCard
          itemLabel="password"
          values={generator.values}
          error={error}
          onRegenerate={regenerate}
          onCopied={(values) => {
            onRecord('Password', values);
          }}
          footer={
            <EntropyMeter
              bits={bits}
              detail={`${plan.pool.length}-character pool × ${options.length} characters`}
            />
          }
        />
      }
      options={
        <>
          <Slider
            label="Length"
            min={PASSWORD_LENGTH.min}
            max={PASSWORD_LENGTH.max}
            value={options.length}
            onValueChange={(length) => {
              generator.setOptions({ length });
            }}
          />

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-sm font-medium text-fg">Character sets</legend>
            {CHARSET_KEYS.map((key) => {
              const checked = options.charsets[key];
              return (
                <Toggle
                  key={key}
                  label={CHARSET_LABELS[key]}
                  description={<code className="font-mono">{CHARSET_SAMPLES[key]}</code>}
                  checked={checked}
                  disabled={checked && enabledCount === 1}
                  onCheckedChange={(enabled) => {
                    setCharset(key, enabled);
                  }}
                />
              );
            })}
            {enabledCount === 1 && (
              <p className="text-xs text-fg-muted">At least one character set must stay on.</p>
            )}
            {plan.emptied.length > 0 && plan.pool.length > 0 && (
              <p className="text-xs text-warning">
                {plan.emptied.map((key) => CHARSET_LABELS[key]).join(', ')}{' '}
                {plan.emptied.length === 1 ? 'has' : 'have'} no characters left after exclusions and{' '}
                {plan.emptied.length === 1 ? 'is' : 'are'} skipped.
              </p>
            )}
          </fieldset>

          <div className="flex flex-col gap-3">
            <Toggle
              label="Exclude ambiguous characters"
              description={
                <>
                  Removes{' '}
                  <code className="font-mono">{toCodePoints(AMBIGUOUS_CHARACTERS).join(' ')}</code>
                </>
              }
              checked={options.excludeAmbiguous}
              onCheckedChange={(excludeAmbiguous) => {
                generator.setOptions({ excludeAmbiguous });
              }}
            />
            <Toggle
              label="Include every selected set"
              description="At least one character from each enabled set."
              checked={options.requireEachCharset}
              onCheckedChange={(requireEachCharset) => {
                generator.setOptions({ requireEachCharset });
              }}
            />
          </div>

          <TextField
            label="Exclude characters"
            placeholder={`e.g. " ' \` / \\`}
            value={options.excludeCharacters}
            maxLength={64}
            hint="Removed from every set — handy for shells, URLs or CSV."
            onChange={(event) => {
              generator.setOptions({ excludeCharacters: event.currentTarget.value });
            }}
          />

          <QuantitySlider value={generator.count} onValueChange={generator.setCount} />
        </>
      }
    />
  );
}

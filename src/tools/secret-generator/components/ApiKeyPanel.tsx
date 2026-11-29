import { useState } from 'react';

import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { TextField } from '@/components/ui/TextField';
import { cn } from '@/utils/cn';

import { useGenerator } from '../hooks/useGenerator';
import { useRegenerateShortcut } from '../hooks/useRegenerateShortcut';
import {
  API_KEY_BYTE_OPTIONS,
  API_KEY_PREFIX_MAX_LENGTH,
  API_KEY_PREFIX_PRESETS,
  apiKeyEntropyBits,
  apiKeyLength,
  type ApiKeyBytes,
  generateApiKeyBodies,
  validateApiKeyPrefix,
} from '../logic/apiKey';
import type { SecretEncoding } from '../logic/encoding';
import { toEnvLines, validateEnvVarName } from '../logic/env';
import type { PanelProps } from '../types';
import { EntropyMeter } from './EntropyMeter';
import { EnvOptions } from './EnvOptions';
import { GeneratorLayout } from './GeneratorLayout';
import { OutputCard } from './OutputCard';
import { QuantitySlider } from './QuantitySlider';

interface ApiKeyBodyOptions {
  encoding: SecretEncoding;
  bytes: ApiKeyBytes;
}

const DEFAULT_BODY_OPTIONS: ApiKeyBodyOptions = { encoding: 'base62', bytes: 32 };

const ENCODING_OPTIONS: readonly Option<SecretEncoding>[] = [
  { value: 'base62', label: 'Base62' },
  { value: 'base64url', label: 'Base64URL' },
  { value: 'hex', label: 'Hex' },
];

const STRENGTH_OPTIONS: readonly Option<ApiKeyBytes>[] = API_KEY_BYTE_OPTIONS.map((bytes) => ({
  value: bytes,
  label: `${bytes * 8}-bit`,
}));

const PREFIX_CHIPS: readonly { label: string; value: string }[] = [
  ...API_KEY_PREFIX_PRESETS.map((prefix) => ({ label: prefix, value: prefix })),
  { label: 'None', value: '' },
];

function generateBodies(options: ApiKeyBodyOptions, count: number): string[] {
  return generateApiKeyBodies(options.encoding, options.bytes, count);
}

export function ApiKeyPanel({ active, onRecord }: PanelProps) {
  // The prefix and .env formatting are display-only: editing them never re-rolls the key.
  const generator = useGenerator(DEFAULT_BODY_OPTIONS, generateBodies);
  const { options } = generator;
  const [prefix, setPrefix] = useState('');
  const [envEnabled, setEnvEnabled] = useState(false);
  const [envName, setEnvName] = useState('API_KEY');

  const prefixError = validateApiKeyPrefix(prefix);
  const envError = envEnabled ? validateEnvVarName(envName) : null;
  const error = prefixError ?? envError;

  const toDisplay = (bodies: readonly string[]) => {
    const keys = bodies.map((body) => prefix + body);
    return envEnabled ? toEnvLines(envName, keys) : keys;
  };
  const values = toDisplay(generator.values);
  const length = apiKeyLength({ prefix, ...options });

  function regenerate() {
    const bodies = generator.regenerate();
    if (!error) onRecord('API key', toDisplay(bodies));
  }
  useRegenerateShortcut(active, regenerate);

  return (
    <GeneratorLayout
      output={
        <OutputCard
          itemLabel="API key"
          values={values}
          error={error}
          meta={`${length} chars`}
          onRegenerate={regenerate}
          onCopied={(copied) => {
            onRecord('API key', copied);
          }}
          footer={
            <EntropyMeter
              bits={apiKeyEntropyBits(options.bytes)}
              detail={`${options.bytes} random bytes · prefix adds no entropy`}
            />
          }
        />
      }
      options={
        <>
          <div className="flex flex-col gap-2">
            <TextField
              label="Prefix"
              placeholder="optional, e.g. sk_live_"
              value={prefix}
              maxLength={API_KEY_PREFIX_MAX_LENGTH + 1}
              error={prefixError}
              onChange={(event) => {
                setPrefix(event.currentTarget.value);
              }}
            />
            <div role="group" aria-label="Prefix presets" className="flex flex-wrap gap-1.5">
              {PREFIX_CHIPS.map((chip) => {
                const selected = prefix === chip.value;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setPrefix(chip.value);
                    }}
                    className={cn(
                      'inline-flex h-7 cursor-pointer items-center rounded-md border px-2.5 text-xs transition-colors',
                      chip.value ? 'font-mono' : '',
                      selected
                        ? 'border-accent/50 bg-accent/10 text-fg'
                        : 'border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg',
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          <OptionGroup
            legend="Encoding"
            options={ENCODING_OPTIONS}
            value={options.encoding}
            onValueChange={(encoding) => {
              generator.setOptions({ encoding });
            }}
          />
          <OptionGroup
            legend="Randomness"
            mono
            options={STRENGTH_OPTIONS}
            value={options.bytes}
            onValueChange={(bytes) => {
              generator.setOptions({ bytes });
            }}
          />
          <QuantitySlider value={generator.count} onValueChange={generator.setCount} />
          <EnvOptions
            enabled={envEnabled}
            onEnabledChange={setEnvEnabled}
            name={envName}
            onNameChange={setEnvName}
            error={envError}
          />
        </>
      }
    />
  );
}

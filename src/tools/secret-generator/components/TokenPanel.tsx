import { useState } from 'react';

import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { Slider } from '@/components/ui/Slider';

import { useGenerator } from '../hooks/useGenerator';
import { useRegenerateShortcut } from '../hooks/useRegenerateShortcut';
import { toEnvLines, validateEnvVarName } from '../logic/env';
import {
  DEFAULT_TOKEN_OPTIONS,
  generateTokens,
  type HexSecretBytes,
  type JwtSecretBits,
  type JwtSecretEncoding,
  NANOID_LENGTH,
  TOKEN_ENV_DEFAULTS,
  type TokenPreset,
  tokenEntropyBits,
} from '../logic/tokens';
import type { PanelProps } from '../types';
import { EntropyMeter } from './EntropyMeter';
import { EnvOptions } from './EnvOptions';
import { GeneratorLayout } from './GeneratorLayout';
import { OutputCard } from './OutputCard';
import { QuantitySlider } from './QuantitySlider';

const PRESET_LABELS: Readonly<Record<TokenPreset, string>> = {
  'jwt-secret': 'JWT secret',
  'uuid-v4': 'UUID v4',
  'uuid-v7': 'UUID v7',
  nanoid: 'NanoID',
  'webhook-secret': 'Webhook secret',
  'hex-secret': 'Hex secret',
};

const PRESET_OPTIONS: readonly Option<TokenPreset>[] = [
  { value: 'jwt-secret', label: PRESET_LABELS['jwt-secret'], description: 'HS256 / HS512 key' },
  { value: 'uuid-v4', label: PRESET_LABELS['uuid-v4'], description: 'Random · RFC 9562' },
  { value: 'uuid-v7', label: PRESET_LABELS['uuid-v7'], description: 'Time-ordered · sortable' },
  { value: 'nanoid', label: PRESET_LABELS.nanoid, description: 'Compact URL-safe ID' },
  {
    value: 'webhook-secret',
    label: PRESET_LABELS['webhook-secret'],
    description: 'whsec_ + 256-bit',
  },
  { value: 'hex-secret', label: PRESET_LABELS['hex-secret'], description: 'AES / CSRF keys' },
];

const JWT_BITS_OPTIONS: readonly Option<JwtSecretBits>[] = [
  { value: 256, label: '256-bit' },
  { value: 512, label: '512-bit' },
];

const JWT_ENCODING_OPTIONS: readonly Option<JwtSecretEncoding>[] = [
  { value: 'base64url', label: 'Base64URL' },
  { value: 'hex', label: 'Hex' },
];

const HEX_BYTES_OPTIONS: readonly Option<HexSecretBytes>[] = [
  { value: 16, label: '16 bytes' },
  { value: 32, label: '32 bytes' },
  { value: 64, label: '64 bytes' },
];

/** Identifiers, not secrets — no strength rating and no .env output. */
const IDENTIFIER_PRESETS: ReadonlySet<TokenPreset> = new Set(['uuid-v4', 'uuid-v7', 'nanoid']);

const ENTROPY_DETAILS: Readonly<Record<TokenPreset, string>> = {
  'jwt-secret': 'Random key bytes',
  'uuid-v4': '122 random bits · version and variant are fixed',
  'uuid-v7': '74 random bits + 48-bit timestamp · identifier, not a secret',
  nanoid: '6 bits per character · identifier, not a secret',
  'webhook-secret': '32 random bytes · whsec_ prefix adds no entropy',
  'hex-secret': 'Random key bytes',
};

export function TokenPanel({ active, onRecord }: PanelProps) {
  const generator = useGenerator(DEFAULT_TOKEN_OPTIONS, generateTokens);
  const { options } = generator;
  const { preset } = options;
  const label = PRESET_LABELS[preset];

  const defaultEnvName = TOKEN_ENV_DEFAULTS[preset];
  const [envEnabled, setEnvEnabled] = useState(false);
  const [envNames, setEnvNames] = useState<Partial<Record<TokenPreset, string>>>({});
  const envName = envNames[preset] ?? defaultEnvName ?? '';
  const useEnv = envEnabled && defaultEnvName !== null;
  const error = useEnv ? validateEnvVarName(envName) : null;

  const toDisplay = (tokens: readonly string[]) =>
    useEnv ? toEnvLines(envName, tokens) : [...tokens];
  const values = toDisplay(generator.values);
  const isIdentifier = IDENTIFIER_PRESETS.has(preset);

  function regenerate() {
    const tokens = generator.regenerate();
    if (!error) onRecord(label, toDisplay(tokens));
  }
  useRegenerateShortcut(active, regenerate);

  return (
    <GeneratorLayout
      output={
        <OutputCard
          itemLabel={label}
          values={values}
          error={error}
          onRegenerate={regenerate}
          onCopied={(copied) => {
            onRecord(label, copied);
          }}
          footer={
            <EntropyMeter
              bits={tokenEntropyBits(options)}
              detail={ENTROPY_DETAILS[preset]}
              showStrength={!isIdentifier}
            />
          }
        />
      }
      options={
        <>
          <OptionGroup
            legend="Preset"
            layout="cards"
            options={PRESET_OPTIONS}
            value={preset}
            onValueChange={(next) => {
              generator.setOptions({ preset: next });
            }}
          />

          {preset === 'jwt-secret' && (
            <>
              <OptionGroup
                legend="Key size"
                mono
                options={JWT_BITS_OPTIONS}
                value={options.jwtBits}
                onValueChange={(jwtBits) => {
                  generator.setOptions({ jwtBits });
                }}
              />
              <OptionGroup
                legend="Encoding"
                options={JWT_ENCODING_OPTIONS}
                value={options.jwtEncoding}
                onValueChange={(jwtEncoding) => {
                  generator.setOptions({ jwtEncoding });
                }}
              />
            </>
          )}

          {preset === 'nanoid' && (
            <Slider
              label="Length"
              min={NANOID_LENGTH.min}
              max={NANOID_LENGTH.max}
              value={options.nanoidLength}
              onValueChange={(nanoidLength) => {
                generator.setOptions({ nanoidLength });
              }}
            />
          )}

          {preset === 'hex-secret' && (
            <OptionGroup
              legend="Size"
              mono
              options={HEX_BYTES_OPTIONS}
              value={options.hexBytes}
              onValueChange={(hexBytes) => {
                generator.setOptions({ hexBytes });
              }}
            />
          )}

          <QuantitySlider value={generator.count} onValueChange={generator.setCount} />

          {defaultEnvName !== null && (
            <EnvOptions
              enabled={envEnabled}
              onEnabledChange={setEnvEnabled}
              name={envName}
              onNameChange={(name) => {
                setEnvNames((previous) => ({ ...previous, [preset]: name }));
              }}
              error={error}
            />
          )}
        </>
      }
    />
  );
}

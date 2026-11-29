import { Alert } from '@/components/ui/Alert';
import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { Slider } from '@/components/ui/Slider';
import { TextField } from '@/components/ui/TextField';
import { cn } from '@/utils/cn';

import { MIN_SCAN_CONTRAST, type ScanRisk } from '../logic/contrast';
import type { EccLevel } from '../logic/qr';
import { COLOR_PRESETS, PNG_SIZES, type PngSize } from './options';

const ECC_OPTIONS: readonly Option<EccLevel>[] = [
  { value: 'L', label: 'L (7%)' },
  { value: 'M', label: 'M (15%)' },
  { value: 'Q', label: 'Q (25%)' },
  { value: 'H', label: 'H (30%)' },
];

const SIZE_OPTIONS: readonly Option<PngSize>[] = PNG_SIZES.map((size) => ({
  value: size,
  label: `${size}px`,
}));

interface ColorFieldProps {
  label: string;
  value: string;
  input: string;
  onInputChange: (input: string) => void;
  onPick: (hex: string) => void;
  error: string | null;
}

function ColorField({ label, value, input, onInputChange, onPick, error }: ColorFieldProps) {
  return (
    <div className="flex items-start gap-2">
      <input
        type="color"
        value={value}
        aria-label={`${label} colour picker`}
        onChange={(event) => {
          onPick(event.currentTarget.value);
        }}
        className="mt-6 size-9 shrink-0 cursor-pointer rounded-md border border-border bg-surface p-1"
      />
      <TextField
        label={`${label} (hex)`}
        value={input}
        maxLength={7}
        error={error}
        className="min-w-0 flex-1"
        onChange={(event) => {
          onInputChange(event.currentTarget.value);
        }}
      />
    </div>
  );
}

interface StyleOptionsProps {
  ecc: EccLevel;
  onEccChange: (ecc: EccLevel) => void;
  margin: number;
  onMarginChange: (margin: number) => void;
  foreground: string;
  background: string;
  foregroundInput: string;
  backgroundInput: string;
  onForegroundInput: (input: string) => void;
  onBackgroundInput: (input: string) => void;
  onPreset: (foreground: string, background: string) => void;
  foregroundError: string | null;
  backgroundError: string | null;
  contrast: { ratio: number; risk: ScanRisk };
  pngSize: PngSize;
  onPngSizeChange: (size: PngSize) => void;
}

export function StyleOptions(props: StyleOptionsProps) {
  const { contrast } = props;
  return (
    <div className="flex flex-col gap-6">
      <OptionGroup
        legend="Error correction"
        options={ECC_OPTIONS}
        value={props.ecc}
        onValueChange={props.onEccChange}
      />
      <Slider
        label="Quiet zone"
        min={1}
        max={8}
        value={props.margin}
        onValueChange={props.onMarginChange}
        formatValue={(value) => `${value} ${value === 1 ? 'module' : 'modules'}`}
      />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium text-fg">Colours</legend>
        <div role="group" aria-label="Colour presets" className="flex flex-wrap gap-1.5">
          {COLOR_PRESETS.map((preset) => {
            const selected =
              props.foreground === preset.foreground && props.background === preset.background;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  props.onPreset(preset.foreground, preset.background);
                }}
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border px-2.5 text-sm transition-colors',
                  selected
                    ? 'border-accent/50 bg-accent/10 text-fg'
                    : 'border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg',
                )}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 rounded-sm">
                  <rect width="16" height="16" fill={preset.background} />
                  <rect x="4" y="4" width="8" height="8" fill={preset.foreground} />
                </svg>
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <ColorField
            label="Foreground"
            value={props.foreground}
            input={props.foregroundInput}
            onInputChange={props.onForegroundInput}
            onPick={(hex) => {
              props.onPreset(hex, props.background);
            }}
            error={props.foregroundError}
          />
          <ColorField
            label="Background"
            value={props.background}
            input={props.backgroundInput}
            onInputChange={props.onBackgroundInput}
            onPick={(hex) => {
              props.onPreset(props.foreground, hex);
            }}
            error={props.backgroundError}
          />
        </div>
        <p className="font-mono text-xs text-fg-muted">Contrast {contrast.ratio.toFixed(1)}:1</p>
        {contrast.risk === 'low-contrast' && (
          <Alert variant="warning" title="Low contrast — may not scan">
            Aim for at least {MIN_SCAN_CONTRAST}:1 between modules and background.
          </Alert>
        )}
        {contrast.risk === 'inverted' && (
          <Alert variant="warning" title="Inverted colours">
            Light modules on a dark background can’t be read by some scanners. Prefer dark on light.
          </Alert>
        )}
      </fieldset>

      <OptionGroup
        legend="PNG export size"
        mono
        options={SIZE_OPTIONS}
        value={props.pngSize}
        onValueChange={props.onPngSizeChange}
      />
    </div>
  );
}

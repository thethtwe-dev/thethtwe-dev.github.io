import { Shuffle } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import { Slider } from '@/components/ui/Slider';
import { TextField } from '@/components/ui/TextField';

import {
  toCssVariable,
  toFlutter,
  toHex,
  toHex6,
  toHslString,
  toOklchString,
  toRgbString,
} from '../logic/format';
import { parseColor } from '../logic/parse';
import { type ColorState, fromRgba, PRESETS, randomColor, toRgba } from '../logic/state';
import { ColorInput } from './ColorInput';
import { Swatch } from './Swatch';

interface PickerPanelProps {
  state: ColorState;
  onChange: (state: ColorState) => void;
  tokenName: string;
  onTokenNameChange: (name: string) => void;
}

export function PickerPanel({ state, onChange, tokenName, onTokenNameChange }: PickerPanelProps) {
  const color = toRgba(state);
  const outputs = [
    { label: 'HEX', value: toHex(color) },
    { label: 'RGB', value: toRgbString(color) },
    { label: 'HSL', value: toHslString(color, state.h) },
    { label: 'OKLCH', value: toOklchString(color) },
    { label: 'Flutter', value: toFlutter(color) },
    { label: 'CSS variable', value: toCssVariable(color, tokenName) },
  ];
  const slide = (patch: Partial<ColorState>) => {
    const next = { ...state, ...patch };
    onChange({ ...next, text: toHex(toRgba(next)) });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardContent className="flex flex-col gap-5">
          <Swatch
            hex={toHex6(color)}
            alpha={state.a}
            className="h-28 w-full rounded-lg border border-border"
          />
          <ColorInput label="Colour" state={state} onChange={onChange} />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onChange(fromRgba(randomColor(), state.h));
              }}
            >
              <Shuffle aria-hidden="true" />
              Random
            </Button>
            <div role="group" aria-label="Presets" className="flex flex-wrap gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  aria-label={`${preset.name} ${preset.hex}`}
                  title={preset.name}
                  className="cursor-pointer rounded-md border border-border p-0.5 hover:border-border-strong"
                  onClick={() => {
                    const parsed = parseColor(preset.hex);
                    if (parsed) onChange(fromRgba(parsed, state.h));
                  }}
                >
                  <Swatch hex={preset.hex} className="size-6 rounded" />
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <Slider
              label="Hue"
              min={0}
              max={360}
              value={Math.round(state.h)}
              formatValue={(v) => `${String(v)}°`}
              onValueChange={(h) => {
                slide({ h });
              }}
            />
            <Slider
              label="Saturation"
              min={0}
              max={100}
              value={Math.round(state.s * 100)}
              formatValue={(v) => `${String(v)}%`}
              onValueChange={(s) => {
                slide({ s: s / 100 });
              }}
            />
            <Slider
              label="Lightness"
              min={0}
              max={100}
              value={Math.round(state.l * 100)}
              formatValue={(v) => `${String(v)}%`}
              onValueChange={(l) => {
                slide({ l: l / 100 });
              }}
            />
            <Slider
              label="Alpha"
              min={0}
              max={100}
              value={Math.round(state.a * 100)}
              formatValue={(v) => `${String(v)}%`}
              onValueChange={(a) => {
                slide({ a: a / 100 });
              }}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Formats</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="flex flex-col divide-y divide-border">
            {outputs.map((output) => (
              <div key={output.label} className="flex items-center justify-between gap-3 py-2">
                <dt className="w-20 shrink-0 text-sm text-fg-muted sm:w-24">{output.label}</dt>
                <dd className="flex min-w-0 flex-1 items-center justify-end gap-1">
                  <code
                    className="text-right font-mono text-sm wrap-anywhere text-fg"
                    title={output.value}
                  >
                    {output.value}
                  </code>
                  <CopyButton
                    iconOnly
                    size="icon-sm"
                    variant="ghost"
                    label={`Copy ${output.label}`}
                    value={output.value}
                  />
                </dd>
              </div>
            ))}
          </dl>
          <TextField
            label="CSS variable name"
            value={tokenName}
            hint="Used for the CSS variable and the palette exports."
            onChange={(event) => {
              onTokenNameChange(event.currentTarget.value);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}

import { useId, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { Slider } from '@/components/ui/Slider';
import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';

import {
  type Background,
  FORMAT_INFO,
  type OptimizeSettings,
  type OutputFormat,
  QUALITY_RANGE,
} from '../logic/output';
import { parseDimension } from '../logic/resize';
import { BACKGROUND_OPTIONS, FORMAT_HINTS, FORMAT_OPTIONS } from './options';

interface SettingsPanelProps {
  settings: OptimizeSettings;
  onSettingsChange: (settings: OptimizeSettings) => void;
}

export function SettingsPanel({ settings, onSettingsChange }: SettingsPanelProps) {
  const [widthText, setWidthText] = useState(settings.maxWidth?.toString() ?? '');
  const [heightText, setHeightText] = useState(settings.maxHeight?.toString() ?? '');
  const width = parseDimension(widthText);
  const height = parseDimension(heightText);
  const lossy = FORMAT_INFO[settings.format].lossy;
  const qualityNoteId = useId();

  const update = (patch: Partial<OptimizeSettings>) => {
    onSettingsChange({ ...settings, ...patch });
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <OptionGroup<OutputFormat>
          legend="Output format"
          options={FORMAT_OPTIONS}
          value={settings.format}
          onValueChange={(format) => {
            update({ format });
          }}
        />
        <p className="mt-2 text-xs text-fg-muted">{FORMAT_HINTS[settings.format]}</p>
      </div>

      <div>
        <Slider
          label="Quality"
          value={settings.quality}
          min={QUALITY_RANGE.min}
          max={QUALITY_RANGE.max}
          disabled={!lossy}
          formatValue={(value) => (lossy ? `${String(value)}%` : 'Lossless')}
          onValueChange={(quality) => {
            update({ quality });
          }}
          aria-describedby={qualityNoteId}
        />
        <p id={qualityNoteId} className="mt-2 text-xs text-fg-muted">
          {lossy
            ? 'Lower quality gives smaller files. 75–85% is a good balance for photos.'
            : 'PNG is lossless, so quality does not apply.'}
        </p>
      </div>

      <fieldset className="min-w-0">
        <legend className="text-sm font-medium text-fg">
          Resize <span className="font-normal text-fg-muted">(optional)</span>
        </legend>
        <div className="mt-2 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Max width"
              inputMode="numeric"
              placeholder="Original"
              mono
              value={widthText}
              error={width.error}
              onChange={(event) => {
                const text = event.currentTarget.value;
                setWidthText(text);
                const parsed = parseDimension(text);
                if (parsed.error === null) update({ maxWidth: parsed.value });
              }}
            />
            <TextField
              label="Max height"
              inputMode="numeric"
              placeholder="Original"
              mono
              value={heightText}
              error={height.error}
              onChange={(event) => {
                const text = event.currentTarget.value;
                setHeightText(text);
                const parsed = parseDimension(text);
                if (parsed.error === null) update({ maxHeight: parsed.value });
              }}
            />
          </div>
          <Toggle
            label="Keep aspect ratio"
            description="Fit inside the box without stretching."
            checked={settings.keepAspectRatio}
            onCheckedChange={(keepAspectRatio) => {
              update({ keepAspectRatio });
            }}
          />
          <Toggle
            label="Do not upscale"
            description="Smaller images keep their original size."
            checked={settings.doNotUpscale}
            onCheckedChange={(doNotUpscale) => {
              update({ doNotUpscale });
            }}
          />
        </div>
      </fieldset>

      {settings.format === 'jpeg' && (
        <div>
          <OptionGroup<Background>
            legend="Background"
            options={BACKGROUND_OPTIONS}
            value={settings.background}
            onValueChange={(background) => {
              update({ background });
            }}
          />
          <p className="mt-2 text-xs text-fg-muted">
            JPEG has no transparency, so transparent areas are filled with this colour.
          </p>
        </div>
      )}

      <Alert title="Location and camera data removed">
        Images are re-encoded in your browser, which strips EXIF metadata such as GPS location,
        camera model and capture time. Orientation is applied first, so photos stay upright.
      </Alert>
    </div>
  );
}

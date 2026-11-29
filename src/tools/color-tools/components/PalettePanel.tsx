import { useState } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { copyToClipboard } from '@/utils/clipboard';
import { cn } from '@/utils/cn';

import type { Rgba } from '../logic/convert';
import {
  type Harmony,
  harmony,
  HARMONIES,
  shadeScale,
  shadesAsCssVariables,
  shadesAsTailwindTheme,
  type Swatch as SwatchData,
} from '../logic/palette';
import { Swatch } from './Swatch';

const HARMONY_OPTIONS = (Object.keys(HARMONIES) as Harmony[]).map((value) => ({
  value,
  label: HARMONIES[value].label,
}));

interface PalettePanelProps {
  color: Rgba;
  tokenName: string;
  onInspect: (hex: string) => void;
}

function SwatchButton({
  swatch,
  copied,
  onCopy,
}: {
  swatch: SwatchData;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Copy ${swatch.label} ${swatch.hex}${swatch.isBase ? ' (your colour)' : ''}`}
      className={cn(
        'group flex min-w-0 cursor-pointer flex-col gap-1 rounded-lg border p-1 text-left hover:border-border-strong',
        swatch.isBase ? 'border-accent' : 'border-border',
      )}
      onClick={onCopy}
    >
      <Swatch hex={swatch.hex} className="h-12 w-full rounded-md" />
      <span className="px-0.5 font-mono text-[11px] leading-tight text-fg-muted">
        <span className="block text-fg">{swatch.label}</span>
        {copied ? 'Copied!' : swatch.hex}
      </span>
    </button>
  );
}

export function PalettePanel({ color, tokenName, onInspect }: PalettePanelProps) {
  const [kind, setKind] = useState<Harmony>('complementary');
  const [copied, setCopied] = useState<string | null>(null);
  const shades = shadeScale(color);
  const harmonies = harmony(color, kind);

  async function copy(hex: string, id: string) {
    const ok = await copyToClipboard(hex);
    setCopied(ok ? id : null);
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Shade scale</CardTitle>
          <CardDescription>
            50–950 in OKLCH: evenly spaced perceived lightness, your hue, chroma kept inside sRGB.
            Click a shade to copy its hex.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-11">
            {shades.map((swatch) => (
              <SwatchButton
                key={swatch.label}
                swatch={swatch}
                copied={copied === `shade-${swatch.label}`}
                onCopy={() => {
                  void copy(swatch.hex, `shade-${swatch.label}`);
                }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton
              size="sm"
              variant="outline"
              label="Copy as CSS variables"
              value={() => shadesAsCssVariables(shades, tokenName)}
            />
            <CopyButton
              size="sm"
              variant="outline"
              label="Copy as Tailwind v4 @theme"
              value={() => shadesAsTailwindTheme(shades, tokenName)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Harmonies</CardTitle>
          <CardDescription>
            Hue rotations in OKLCH that keep lightness and chroma, so the set feels balanced.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <OptionGroup<Harmony>
            legend="Harmony"
            options={HARMONY_OPTIONS}
            value={kind}
            onValueChange={setKind}
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {harmonies.map((swatch) => (
              <div key={swatch.label} className="flex flex-col gap-1">
                <SwatchButton
                  swatch={swatch}
                  copied={copied === `harmony-${swatch.label}`}
                  onCopy={() => {
                    void copy(swatch.hex, `harmony-${swatch.label}`);
                  }}
                />
                {!swatch.isBase && (
                  <button
                    type="button"
                    className="cursor-pointer text-xs text-accent underline-offset-2 hover:underline"
                    onClick={() => {
                      onInspect(swatch.hex);
                    }}
                  >
                    Use this colour
                  </button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <p role="status" className="sr-only">
        {copied ? 'Copied to clipboard.' : ''}
      </p>
    </div>
  );
}

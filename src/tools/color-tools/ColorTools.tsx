import { useState } from 'react';

import { Tabs } from '@/components/ui/Tabs';

import { parseColor } from './logic/parse';
import { type ColorState, fromRgba, initialColor, toRgba } from './logic/state';
import { ContrastPanel } from './components/ContrastPanel';
import { PalettePanel } from './components/PalettePanel';
import { PickerPanel } from './components/PickerPanel';

type ColorTab = 'convert' | 'palette' | 'contrast';

/**
 * Color Tools — converter & picker, OKLCH shades & harmonies, and WCAG contrast. All tabs share
 * the active colour (the contrast foreground), so switching tabs keeps your place.
 */
export default function ColorTools() {
  const [tab, setTab] = useState<ColorTab>('convert');
  const [color, setColor] = useState<ColorState>(() => initialColor('#10b981'));
  const [background, setBackground] = useState<ColorState>(() => initialColor('#ffffff'));
  const [tokenName, setTokenName] = useState('brand');

  return (
    <Tabs
      label="Colour tool"
      value={tab}
      onValueChange={setTab}
      items={[
        {
          value: 'convert',
          label: 'Converter & picker',
          content: (
            <PickerPanel
              state={color}
              onChange={setColor}
              tokenName={tokenName}
              onTokenNameChange={setTokenName}
            />
          ),
        },
        {
          value: 'palette',
          label: 'Palette & shades',
          content: (
            <PalettePanel
              color={toRgba(color)}
              tokenName={tokenName}
              onInspect={(hex) => {
                const parsed = parseColor(hex);
                if (parsed) setColor(fromRgba(parsed, color.h));
                setTab('convert');
              }}
            />
          ),
        },
        {
          value: 'contrast',
          label: 'WCAG contrast',
          content: (
            <ContrastPanel
              foreground={color}
              background={background}
              onForegroundChange={setColor}
              onBackgroundChange={setBackground}
            />
          ),
        },
      ]}
    />
  );
}

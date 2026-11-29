import { ArrowUpDown, Check, X } from 'lucide-react';
import { useRef } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

import {
  formatRatio,
  nearestPassingForeground,
  passes,
  wcagContrast,
  WCAG_LEVELS,
} from '../logic/contrast';
import { toHex, toRgbString } from '../logic/format';
import { type ColorState, fromRgba, toRgba } from '../logic/state';
import { useCssVariables } from '../hooks/useCssVariables';
import { ColorInput } from './ColorInput';
import { Swatch } from './Swatch';

interface ContrastPanelProps {
  foreground: ColorState;
  background: ColorState;
  onForegroundChange: (state: ColorState) => void;
  onBackgroundChange: (state: ColorState) => void;
}

export function ContrastPanel({
  foreground,
  background,
  onForegroundChange,
  onBackgroundChange,
}: ContrastPanelProps) {
  const fg = toRgba(foreground);
  const bg = toRgba(background);
  const ratio = wcagContrast(fg, bg);
  const passesAa = ratio >= 4.5;
  const suggestion = passesAa ? null : nearestPassingForeground(fg, bg, 4.5);

  const preview = useRef<HTMLDivElement>(null);
  useCssVariables(preview, { '--preview-fg': toRgbString(fg), '--preview-bg': toRgbString(bg) });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <ColorInput label="Text (foreground)" state={foreground} onChange={onForegroundChange} />
          <Button
            size="sm"
            variant="outline"
            className="self-start"
            onClick={() => {
              onForegroundChange({ ...background });
              onBackgroundChange({ ...foreground });
            }}
          >
            <ArrowUpDown aria-hidden="true" />
            Swap
          </Button>
          <ColorInput label="Background" state={background} onChange={onBackgroundChange} />

          <div className="mt-2 flex items-baseline justify-between gap-3">
            <p className="text-sm text-fg-muted">Contrast ratio</p>
            <p
              role="status"
              aria-label="Contrast ratio"
              className="font-mono text-3xl font-semibold text-fg tabular-nums"
            >
              {formatRatio(ratio)}
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-2" aria-label="WCAG results">
            {WCAG_LEVELS.map((level) => {
              const ok = passes(ratio, level);
              return (
                <li
                  key={level.id}
                  className="flex flex-col gap-1 rounded-lg border border-border p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-fg">{level.label}</span>
                    <Badge variant={ok ? 'accent' : 'danger'}>
                      {ok ? (
                        <Check aria-hidden="true" className="size-3" />
                      ) : (
                        <X aria-hidden="true" className="size-3" />
                      )}
                      {ok ? 'Pass' : 'Fail'}
                    </Badge>
                  </div>
                  <span className="text-xs text-fg-muted">
                    {level.minimum}:1 · {level.detail}
                  </span>
                </li>
              );
            })}
          </ul>

          {!passesAa && (
            <div className="flex flex-col gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3">
              <p className="text-sm font-medium text-fg">Nearest passing text colour (AA 4.5:1)</p>
              {suggestion ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Swatch
                    hex={toHex({ ...suggestion.color, a: 1 })}
                    className="size-8 rounded-md border border-border"
                  />
                  <code className="font-mono text-sm text-fg">{toHex(suggestion.color)}</code>
                  <span className="text-xs text-fg-muted">{formatRatio(suggestion.ratio)}</span>
                  <Button
                    size="sm"
                    variant="primary"
                    className="ml-auto"
                    onClick={() => {
                      onForegroundChange(fromRgba(suggestion.color, foreground.h));
                    }}
                  >
                    Apply
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-fg-muted">
                  No text colour reaches 4.5:1 on this background — adjust the background instead.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            ref={preview}
            className="flex flex-col gap-4 rounded-lg border border-border bg-(--preview-bg) p-5 text-(--preview-fg)"
          >
            <p className="text-base">
              Normal text (16px). The quick brown fox jumps over the lazy dog.
            </p>
            <p className="text-2xl font-bold">Large bold text (24px)</p>
            <p lang="my" className="text-base">
              မင်္ဂလာပါ — မြန်မာစာ နမူနာ
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex h-9 items-center rounded-lg border-2 border-(--preview-fg) px-4 text-sm font-medium">
                Outlined button
              </span>
              <span className="inline-flex size-9 items-center justify-center rounded-full border-2 border-(--preview-fg)">
                <Check aria-hidden="true" className="size-4" />
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

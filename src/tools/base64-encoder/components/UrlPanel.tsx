import { useState } from 'react';

import { CopyButton } from '@/components/ui/CopyButton';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextArea } from '@/components/ui/TextArea';
import { Toggle } from '@/components/ui/Toggle';

import { decodeUrl, encodeUrl, parseQueryParams, type UrlMode } from '../logic/url';
import { formatStats } from './format';
import { type Direction, URL_MODE_OPTIONS } from './options';
import { DirectionBar, OutputArea } from './shared';

export function UrlPanel() {
  const [direction, setDirection] = useState<Direction>('decode');
  const [mode, setMode] = useState<UrlMode>('component');
  const [plus, setPlus] = useState(true);
  const [text, setText] = useState(
    'https://example.com/search?q=hello%20world&lang=my&city=Yangon+Region',
  );

  const encoding = direction === 'encode';
  const result =
    text === '' ? null : encoding ? encodeUrl(text, mode, plus) : decodeUrl(text, mode, plus);
  const output = result?.ok ? result.text : '';
  const params = parseQueryParams(text);
  const plusApplies = !encoding || mode === 'component';

  return (
    <div className="flex flex-col gap-5">
      <DirectionBar
        direction={direction}
        onDirectionChange={setDirection}
        canSwap={output !== ''}
        onSwap={() => {
          setText(output);
          setDirection(encoding ? 'decode' : 'encode');
        }}
      >
        <OptionGroup<UrlMode>
          legend="Mode"
          options={URL_MODE_OPTIONS}
          value={mode}
          onValueChange={setMode}
        />
        <Toggle
          label="+ means space"
          description="Form / query-string encoding"
          checked={plus && plusApplies}
          disabled={!plusApplies}
          onCheckedChange={setPlus}
        />
      </DirectionBar>
      <p className="-mt-2 text-xs text-fg-muted">
        {mode === 'component'
          ? 'Component (encodeURIComponent): for one query value or path segment — escapes / ? & = # too.'
          : 'Full URL (encodeURI): keeps URL structure like / ? & = # intact.'}
      </p>

      <TextArea
        label={encoding ? 'Text or URL' : 'Encoded text or URL'}
        rows={4}
        value={text}
        hint={text === '' ? undefined : formatStats(text)}
        onChange={(event) => {
          setText(event.currentTarget.value);
        }}
      />
      <OutputArea
        label={encoding ? 'Encoded' : 'Decoded'}
        value={output}
        error={result && !result.ok ? result.error : null}
        placeholder="The result appears here."
      />

      {params && (
        <div role="region" aria-label="Query parameters" className="relative overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="pb-2 text-left text-sm font-medium text-fg">
              Query parameters ({params.length})
            </caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-fg-muted">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Key
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Value (decoded)
                </th>
                <th scope="col" className="w-10 py-2">
                  <span className="sr-only">Copy</span>
                </th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {params.map((param, index) => (
                <tr
                  key={`${param.key}-${String(index)}`}
                  className="border-b border-border align-top last:border-0"
                >
                  <td className="py-1.5 pr-3 break-all text-fg-muted">{param.key}</td>
                  <td className="py-1.5 pr-3 break-all text-fg">{param.value}</td>
                  <td className="py-1">
                    <CopyButton
                      iconOnly
                      size="icon-sm"
                      variant="ghost"
                      label={`Copy value of ${param.key}`}
                      value={param.value}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

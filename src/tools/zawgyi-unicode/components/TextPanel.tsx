import { ArrowLeftRight, Eraser, FileText } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextArea } from '@/components/ui/TextArea';
import { useAsync } from '@/hooks/useAsync';

import { convertText, type Direction, outputEncoding, planFor } from '../logic/convert';
import { detectEncoding } from '../logic/detect';
import { UNICODE_SAMPLE, ZAWGYI_SAMPLE } from '../logic/sample';
import { EncodingBadge } from './EncodingBadge';
import { DIRECTION_OPTIONS, langFor } from './options';
import { ZawgyiNote } from './ZawgyiNote';

const count = (text: string) => Array.from(text).length.toLocaleString('en-US');

export function TextPanel() {
  const [input, setInput] = useState('');
  const [direction, setDirection] = useState<Direction>('auto');
  const text = useDeferredValue(input);
  const detection = useMemo(() => detectEncoding(text), [text]);
  const plan = planFor(direction, detection);
  const target = outputEncoding(plan);

  const result = useAsync(text === '' ? null : `${plan}:${text}`, (signal) =>
    convertText(text, plan, { signal }),
  );
  const converted =
    result.status === 'success'
      ? result.value
      : result.status === 'pending'
        ? result.stale
        : undefined;
  const output = text === '' ? '' : (converted?.text ?? '');

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <OptionGroup<Direction>
          legend="Direction"
          options={DIRECTION_OPTIONS}
          value={direction}
          onValueChange={setDirection}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={output === '' || plan === 'none'}
          onClick={() => {
            setInput(output);
            if (direction !== 'auto') setDirection(direction === 'z2u' ? 'u2z' : 'z2u');
          }}
        >
          <ArrowLeftRight aria-hidden="true" />
          Swap
        </Button>
      </div>

      <EncodingBadge detection={detection} />

      <div className="grid gap-5 lg:grid-cols-2">
        <TextArea
          label="Input"
          mono={false}
          rows={10}
          lang={langFor(detection.encoding)}
          placeholder="Paste Zawgyi or Unicode Burmese text…"
          value={input}
          onChange={(event) => {
            setInput(event.currentTarget.value);
          }}
          actions={
            <div className="flex flex-wrap items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setInput(ZAWGYI_SAMPLE);
                }}
              >
                <FileText aria-hidden="true" />
                Zawgyi sample
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setInput(UNICODE_SAMPLE);
                }}
              >
                <FileText aria-hidden="true" />
                Unicode sample
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-disabled={input === ''}
                onClick={() => {
                  setInput('');
                }}
              >
                <Eraser aria-hidden="true" />
                Clear
              </Button>
            </div>
          }
        />
        <TextArea
          label={
            target === null ? 'Output' : `Output (${target === 'zawgyi' ? 'Zawgyi' : 'Unicode'})`
          }
          mono={false}
          rows={10}
          readOnly
          lang={langFor(target)}
          placeholder="The converted text appears here."
          value={output}
          actions={<CopyButton size="sm" variant="ghost" value={output} disabled={output === ''} />}
        />
      </div>

      <p className="text-xs text-fg-muted tabular-nums">
        {text === ''
          ? 'Everything is converted in your browser; nothing is uploaded.'
          : plan === 'none'
            ? 'No Myanmar text to convert — the output is unchanged.'
            : `${count(text)} → ${count(output)} characters · ${String(converted?.changedLines ?? 0)} of ${String(converted?.totalLines ?? 0)} lines changed${plan === 'fix-mixed' ? ' (Zawgyi lines converted, Unicode lines kept)' : ''}`}
      </p>

      {target === 'zawgyi' && output !== '' && <ZawgyiNote />}
    </div>
  );
}

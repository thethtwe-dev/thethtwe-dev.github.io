import { useState } from 'react';

import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextArea } from '@/components/ui/TextArea';
import { decodeEntitiesCounted, encodeEntities, type EntityEncoding } from '@/utils/entities';

import { count, formatStats } from './format';
import { type Direction, ENTITY_OPTIONS } from './options';
import { DirectionBar, OutputArea } from './shared';

export function EntitiesPanel() {
  const [direction, setDirection] = useState<Direction>('encode');
  const [mode, setMode] = useState<EntityEncoding>('minimal');
  const [text, setText] = useState('<p class="note">Tom & Jerry’s café — မင်္ဂလာပါ</p>');

  const encoding = direction === 'encode';
  const result = encoding ? encodeEntities(text, mode) : decodeEntitiesCounted(text);
  const output = text === '' ? '' : result.text;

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
        {encoding && (
          <OptionGroup<EntityEncoding>
            legend="Escape"
            options={ENTITY_OPTIONS}
            value={mode}
            onValueChange={setMode}
          />
        )}
      </DirectionBar>
      <p className="-mt-2 text-xs text-fg-muted">
        {encoding
          ? mode === 'minimal'
            ? 'Escapes & < > " \' — enough to show text safely inside HTML.'
            : 'Also writes every non-ASCII character as &#x…; for ASCII-only files and emails.'
          : 'Decodes named (&amp;), decimal (&#169;) and hex (&#x1F600;) references. Unknown names are left as written.'}
      </p>
      <TextArea
        label={encoding ? 'Text' : 'HTML with entities'}
        rows={5}
        value={text}
        hint={text === '' ? undefined : formatStats(text)}
        onChange={(event) => {
          setText(event.currentTarget.value);
        }}
      />
      <OutputArea
        label={encoding ? 'Escaped HTML' : 'Decoded text'}
        value={output}
        error={null}
        placeholder="The result appears here."
        hint={
          output === ''
            ? undefined
            : `${count(result.count)} ${result.count === 1 ? 'reference' : 'references'} ${encoding ? 'written' : 'decoded'} · ${formatStats(output)}`
        }
      />
    </div>
  );
}

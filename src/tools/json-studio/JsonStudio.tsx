import { useDeferredValue, useMemo, useState } from 'react';

import { Tabs } from '@/components/ui/Tabs';

import { FormatPanel } from './components/FormatPanel';
import { JsonInput } from './components/JsonInput';
import { ModelPanel } from './components/ModelPanel';
import { parseJson } from './logic/parse';
import { computeStats } from './logic/stats';

type StudioTab = 'format' | 'model';

/**
 * JSON Studio — validate (with line/column errors), format/minify/sort, and generate
 * Dart (Flutter) or TypeScript models from one shared input. Nothing leaves the page.
 */
export default function JsonStudio() {
  const [text, setText] = useState('');
  const [tab, setTab] = useState<StudioTab>('format');
  // Parsing large inputs shouldn't block typing.
  const deferredText = useDeferredValue(text);

  const result = useMemo(
    () => (deferredText.trim() === '' ? null : parseJson(deferredText)),
    [deferredText],
  );
  const node = result?.ok ? result.value : null;
  const stats = useMemo(
    () => (node ? computeStats(deferredText, node) : null),
    [node, deferredText],
  );

  return (
    <div className="flex flex-col gap-6">
      <JsonInput
        value={text}
        onChange={setText}
        result={result}
        stats={stats}
        parsedText={deferredText}
      />
      <Tabs
        label="JSON tools"
        value={tab}
        onValueChange={setTab}
        items={[
          { value: 'format', label: 'Format & Validate', content: <FormatPanel node={node} /> },
          { value: 'model', label: 'Model Generator', content: <ModelPanel node={node} /> },
        ]}
      />
    </div>
  );
}

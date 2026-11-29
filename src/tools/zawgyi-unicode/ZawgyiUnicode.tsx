import { useState } from 'react';

import { Tabs } from '@/components/ui/Tabs';

import { FilePanel } from './components/FilePanel';
import { TextPanel } from './components/TextPanel';

type ConverterTab = 'text' | 'file';

/**
 * Zawgyi ↔ Unicode — Google's myanmar-tools detector and ICU-derived conversion rules
 * (vendored, Apache-2.0), running entirely in the browser.
 */
export default function ZawgyiUnicode() {
  const [tab, setTab] = useState<ConverterTab>('text');
  return (
    <div className="flex flex-col gap-6">
      <Tabs
        label="Input type"
        value={tab}
        onValueChange={setTab}
        items={[
          { value: 'text', label: 'Text', content: <TextPanel /> },
          { value: 'file', label: 'File (.srt / .txt)', content: <FilePanel /> },
        ]}
      />
      <p className="text-xs text-fg-subtle">
        Detection model and conversion rules:{' '}
        <a
          href="https://github.com/google/myanmar-tools"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-fg"
        >
          Google myanmar-tools
        </a>{' '}
        (Apache-2.0), derived from ICU’s Zawgyi transliterator.
      </p>
    </div>
  );
}

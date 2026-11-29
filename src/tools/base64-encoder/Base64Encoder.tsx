import { useState } from 'react';

import { Tabs } from '@/components/ui/Tabs';

import { Base64Panel } from './components/Base64Panel';
import { EntitiesPanel } from './components/EntitiesPanel';
import { UrlPanel } from './components/UrlPanel';

type EncoderTab = 'base64' | 'url' | 'entities';

/** Base64 & URL Encoder — Base64/Base64URL/data URIs, percent-encoding and HTML entities. */
export default function Base64Encoder() {
  const [tab, setTab] = useState<EncoderTab>('base64');
  return (
    <Tabs
      label="Encoding"
      value={tab}
      onValueChange={setTab}
      items={[
        { value: 'base64', label: 'Base64', content: <Base64Panel /> },
        { value: 'url', label: 'URL', content: <UrlPanel /> },
        { value: 'entities', label: 'HTML entities', content: <EntitiesPanel /> },
      ]}
    />
  );
}

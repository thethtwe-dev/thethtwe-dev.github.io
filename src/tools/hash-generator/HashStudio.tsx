import { useState } from 'react';

import { Tabs } from '@/components/ui/Tabs';

import { HashPanel } from './components/HashPanel';
import { HmacPanel } from './components/HmacPanel';

type StudioTab = 'hash' | 'hmac';

/**
 * Hash & HMAC Studio — SHA digests of text or files and HMAC signatures, computed locally
 * with `crypto.subtle`. Inputs, keys and results live in React state only.
 */
export default function HashStudio() {
  const [tab, setTab] = useState<StudioTab>('hash');
  return (
    <Tabs
      label="Mode"
      value={tab}
      onValueChange={setTab}
      items={[
        { value: 'hash', label: 'Hash', content: <HashPanel /> },
        { value: 'hmac', label: 'HMAC', content: <HmacPanel /> },
      ]}
    />
  );
}

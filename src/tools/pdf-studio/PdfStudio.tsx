import { useEffect, useState } from 'react';

import { Tabs } from '@/components/ui/Tabs';

import { ImagesPanel } from './components/ImagesPanel';
import { MergePanel } from './components/MergePanel';
import { SplitPanel } from './components/SplitPanel';
import { loadEngine } from './loadEngine';

type StudioTab = 'merge' | 'split' | 'images';

/**
 * PDF Studio — merge, split/rotate and images-to-PDF with pdf-lib, entirely in the browser.
 * Files stay in memory (React state); outputs are downloaded and never stored.
 */
export default function PdfStudio() {
  const [tab, setTab] = useState<StudioTab>('merge');

  // Fetch the pdf-lib chunk in the background so the first operation doesn't wait for it.
  useEffect(() => {
    loadEngine().catch(() => undefined);
  }, []);

  return (
    <Tabs
      label="PDF tool"
      value={tab}
      onValueChange={setTab}
      items={[
        { value: 'merge', label: 'Merge PDFs', content: <MergePanel /> },
        { value: 'split', label: 'Split & Rotate', content: <SplitPanel /> },
        { value: 'images', label: 'Images → PDF', content: <ImagesPanel /> },
      ]}
    />
  );
}

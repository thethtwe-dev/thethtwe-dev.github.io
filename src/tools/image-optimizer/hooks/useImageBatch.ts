import { useEffect, useState, useSyncExternalStore } from 'react';

import { createImageBatch } from '../batch';
import { optimizeImage } from '../codec';

/** The tool's image batch store, disposed (all work aborted, all blob URLs revoked) on unmount. */
export function useImageBatch() {
  const [batch] = useState(() =>
    createImageBatch({
      optimize: optimizeImage,
      createUrl: (blob) => URL.createObjectURL(blob),
      revokeUrl: (url) => {
        URL.revokeObjectURL(url);
      },
      createId: () => crypto.randomUUID(),
    }),
  );
  useEffect(
    () => () => {
      batch.dispose();
    },
    [batch],
  );
  const snapshot = useSyncExternalStore(batch.subscribe, batch.getSnapshot);
  return { batch, ...snapshot };
}

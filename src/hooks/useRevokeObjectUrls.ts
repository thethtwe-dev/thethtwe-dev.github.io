import { useEffect, useRef } from 'react';

/**
 * Own the lifetime of `blob:` URLs created in event handlers: after each commit, revoke any
 * URL that is no longer in `urls`, and revoke everything on unmount. Revoking after commit
 * (never during render) means an image that is still displayed is never revoked.
 */
export function useRevokeObjectUrls(urls: readonly string[]): void {
  const live = useRef(new Set<string>());

  useEffect(() => {
    const current = new Set(urls);
    for (const url of live.current) {
      if (!current.has(url)) URL.revokeObjectURL(url);
    }
    live.current = current;
  }, [urls]);

  useEffect(
    () => () => {
      for (const url of live.current) URL.revokeObjectURL(url);
      live.current = new Set();
    },
    [],
  );
}

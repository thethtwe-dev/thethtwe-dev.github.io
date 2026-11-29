import { type RefObject, useEffect } from 'react';

/**
 * Point an `<img>` at a Blob through a `blob:` URL that lives exactly as long as the effect:
 * created after commit, revoked on change/unmount. No state is involved, so StrictMode's
 * double-run creates and revokes a URL cleanly instead of leaving a dead one on screen.
 */
export function useObjectUrlSrc(ref: RefObject<HTMLImageElement | null>, blob: Blob | null): void {
  useEffect(() => {
    const image = ref.current;
    if (!image || !blob) return;
    const url = URL.createObjectURL(blob);
    image.src = url;
    return () => {
      image.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [ref, blob]);
}

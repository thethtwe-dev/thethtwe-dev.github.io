/**
 * Clipboard helpers. Uses the async Clipboard API only — it requires a secure
 * context (HTTPS or localhost), which GitHub Pages and the Vite dev server provide.
 */

function getClipboard(): Clipboard | undefined {
  if (typeof navigator === 'undefined') return undefined;
  // `navigator.clipboard` is undefined in insecure contexts and some embedded webviews,
  // even though lib.dom types it as always present.
  return (navigator as Partial<Navigator>).clipboard;
}

export function isClipboardSupported(): boolean {
  return getClipboard() !== undefined;
}

/**
 * Copy text to the clipboard.
 * @returns `true` on success, `false` if the API is unavailable or permission was denied.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  const clipboard = getClipboard();
  if (!clipboard) return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Whether PNG images can be written to the clipboard (async Clipboard API + ClipboardItem). */
export function isImageClipboardSupported(): boolean {
  const clipboard = getClipboard();
  if (!clipboard || typeof clipboard.write !== 'function' || !('ClipboardItem' in globalThis)) {
    return false;
  }
  return typeof ClipboardItem.supports === 'function' ? ClipboardItem.supports('image/png') : true;
}

/**
 * Copy a PNG to the clipboard. Accepts a promise so the ClipboardItem is created synchronously
 * inside the user gesture (required by Safari) while the image is still rendering.
 */
export async function copyImageToClipboard(png: Blob | Promise<Blob>): Promise<boolean> {
  const clipboard = getClipboard();
  if (!clipboard || !isImageClipboardSupported()) return false;
  try {
    await clipboard.write([new ClipboardItem({ 'image/png': png })]);
    return true;
  } catch {
    return false;
  }
}

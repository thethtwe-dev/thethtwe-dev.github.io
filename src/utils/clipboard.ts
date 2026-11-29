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

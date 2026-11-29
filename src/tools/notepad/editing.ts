/**
 * Replace `[start, end)` of a textarea through the browser's own editing pipeline, so the change
 * lands on the native undo stack (⌘Z / Ctrl+Z undoes a Replace, a Replace all or an indent).
 *
 * Returns false when the browser could not do it (e.g. jsdom); the caller then sets the new
 * value itself, which works but cannot be undone with ⌘Z.
 */
export function insertText(
  textarea: HTMLTextAreaElement,
  start: number,
  end: number,
  text: string,
): boolean {
  const expected = textarea.value.slice(0, start) + text + textarea.value.slice(end);
  const { scrollTop, scrollLeft } = textarea;
  textarea.focus({ preventScroll: true });
  textarea.setSelectionRange(start, end);
  let inserted: boolean;
  try {
    inserted =
      text === ''
        ? // eslint-disable-next-line @typescript-eslint/no-deprecated -- execCommand is still the only API that edits a textarea while keeping the browser's undo history.
          document.execCommand('delete')
        : // eslint-disable-next-line @typescript-eslint/no-deprecated -- as above.
          document.execCommand('insertText', false, text);
  } catch {
    inserted = false;
  }
  textarea.scrollTop = scrollTop;
  textarea.scrollLeft = scrollLeft;
  return inserted && textarea.value === expected;
}

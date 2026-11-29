/** "⌘S" on Apple devices, "Ctrl+S" elsewhere (for button tooltips). */
export function shortcut(key: string, { shift = false } = {}): string {
  const apple = /Mac|iPhone|iPad/.test(navigator.userAgent);
  if (apple) return `${shift ? '⇧' : ''}⌘${key}`;
  return `Ctrl+${shift ? 'Shift+' : ''}${key}`;
}

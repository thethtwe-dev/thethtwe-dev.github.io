/**
 * File System Access API (Chrome, Edge, Opera): open a file and later write straight back to it.
 * Other browsers fall back to <input type="file"> and downloads — callers check `hasFilePickers()`.
 * The API is Chromium-only, so its pickers are not in TypeScript's DOM library; the minimal
 * shapes used here are declared locally.
 */

interface FilePickerType {
  description: string;
  accept: Record<string, readonly string[]>;
}

interface OpenFilePicker {
  showOpenFilePicker: (options: {
    types: readonly FilePickerType[];
    multiple: false;
  }) => Promise<FileSystemFileHandle[]>;
}

interface SaveFilePicker {
  showSaveFilePicker: (options: {
    suggestedName: string;
    types: readonly FilePickerType[];
  }) => Promise<FileSystemFileHandle>;
}

type PickerWindow = Window & OpenFilePicker & SaveFilePicker;

/** Extensions offered first in the picker; "All files" stays available too. */
export const TEXT_EXTENSIONS = [
  '.txt',
  '.md',
  '.markdown',
  '.text',
  '.log',
  '.csv',
  '.tsv',
  '.json',
  '.xml',
  '.yaml',
  '.yml',
  '.ini',
  '.conf',
  '.srt',
  '.html',
  '.css',
  '.js',
  '.ts',
] as const;

const TEXT_TYPES: readonly FilePickerType[] = [
  { description: 'Text files', accept: { 'text/plain': TEXT_EXTENSIONS } },
];

function pickerWindow(): PickerWindow | null {
  const candidate: Window = window;
  return 'showOpenFilePicker' in candidate &&
    typeof candidate.showOpenFilePicker === 'function' &&
    'showSaveFilePicker' in candidate &&
    typeof candidate.showSaveFilePicker === 'function'
    ? (candidate as PickerWindow)
    : null;
}

export function hasFilePickers(): boolean {
  return pickerWindow() !== null;
}

/** The user closed the picker (not an error worth showing). */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/** Ask for a file to open; null when cancelled or unsupported. */
export async function pickFileToOpen(): Promise<FileSystemFileHandle | null> {
  const picker = pickerWindow();
  if (!picker) return null;
  try {
    const [handle] = await picker.showOpenFilePicker({ types: TEXT_TYPES, multiple: false });
    return handle ?? null;
  } catch (error) {
    if (isAbortError(error)) return null;
    throw error;
  }
}

/** Ask where to save; null when cancelled or unsupported. */
export async function pickFileToSave(suggestedName: string): Promise<FileSystemFileHandle | null> {
  const picker = pickerWindow();
  if (!picker) return null;
  try {
    return await picker.showSaveFilePicker({ suggestedName, types: TEXT_TYPES });
  } catch (error) {
    if (isAbortError(error)) return null;
    throw error;
  }
}

/** Overwrite a file on disk (the browser asks the user for write permission the first time). */
export async function writeFile(handle: FileSystemFileHandle, text: string): Promise<void> {
  const writable = await handle.createWritable();
  try {
    await writable.write(text);
  } finally {
    await writable.close();
  }
}

/** A readable reason for a failed open or save. */
export function fileErrorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return 'Permission to use the file was denied.';
  }
  if (error instanceof DOMException && error.name === 'NotFoundError') {
    return 'The file no longer exists (it may have been moved or deleted).';
  }
  return error instanceof Error && error.message !== '' ? error.message : 'Unknown error.';
}

import {
  cleanTitle,
  createNotes,
  isPristine,
  MAX_TABS,
  mergeTabs,
  type NewTab,
  type NotesState,
} from './tabs';
import type { Eol } from './text';

/**
 * Notepad persistence. The notepad is the one tool allowed to store user text in the browser
 * (CLAUDE.md, security rule 5): plain-text drafts the user chose to keep, under
 * `thethtwe-tools:notepad:*`, on this device only, with auto-save switchable off and a
 * two-click wipe. Everything here takes the storage object as a parameter so it is testable.
 */

export const STORAGE_PREFIX = 'thethtwe-tools:notepad:';
export const NOTES_KEY = `${STORAGE_PREFIX}notes`;
export const SETTINGS_KEY = `${STORAGE_PREFIX}settings`;
const NOTES_VERSION = 1;

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type WriteResult = { ok: true } | { ok: false; reason: 'quota' | 'unavailable' };

/** Storage full: Chrome/Safari say QuotaExceededError, older Firefox NS_ERROR_DOM_QUOTA_REACHED. */
export function isQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
}

export function readItem(storage: StorageLike | null, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

export function writeItem(storage: StorageLike | null, key: string, value: string): WriteResult {
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    storage.setItem(key, value);
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: isQuotaError(error) ? 'quota' : 'unavailable' };
  }
}

export function removeItem(storage: StorageLike | null, key: string): void {
  try {
    storage?.removeItem(key);
  } catch {
    // Storage disabled: there is nothing stored to remove.
  }
}

/* ------------------------------------------------------------------------------- notes */

export interface StoredNote {
  title: string;
  text: string;
  eol: Eol;
}

export interface StoredNotes {
  notes: readonly StoredNote[];
  activeIndex: number;
}

export function serializeNotes(state: NotesState): string {
  return JSON.stringify({
    version: NOTES_VERSION,
    activeIndex: Math.max(
      0,
      state.tabs.findIndex((tab) => tab.id === state.activeId),
    ),
    notes: state.tabs.map(({ title, text, eol }) => ({ title, text, eol })),
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseNote(value: unknown, index: number): StoredNote | null {
  if (!isRecord(value) || typeof value.text !== 'string') return null;
  const title = typeof value.title === 'string' ? cleanTitle(value.title) : '';
  return {
    title: title === '' ? `Untitled ${String(index + 1)}` : title,
    text: value.text.replace(/\r\n?/g, '\n'),
    eol: value.eol === 'crlf' ? 'crlf' : 'lf',
  };
}

/**
 * Read stored notes defensively: anything unreadable (bad JSON, another version, a tampered
 * entry) is skipped, and null means "nothing usable — start fresh".
 */
export function parseNotes(raw: string | null): StoredNotes | null {
  if (raw === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.version !== NOTES_VERSION || !Array.isArray(data.notes)) {
    return null;
  }
  const notes = data.notes
    .slice(0, MAX_TABS)
    .map(parseNote)
    .filter((note) => note !== null);
  if (notes.length === 0) return null;
  const index = typeof data.activeIndex === 'number' ? Math.trunc(data.activeIndex) : 0;
  return { notes, activeIndex: Math.min(Math.max(0, index), notes.length - 1) };
}

/** Stored notes as new tabs with the given ids. */
export function storedToTabs(stored: StoredNotes, makeId: () => string): NewTab[] {
  return stored.notes.map((note) => ({ id: makeId(), ...note }));
}

/** Persist the workspace; an untouched workspace removes the stored copy instead. */
export function saveNotes(storage: StorageLike | null, state: NotesState): WriteResult {
  if (isPristine(state)) {
    removeItem(storage, NOTES_KEY);
    return storage ? { ok: true } : { ok: false, reason: 'unavailable' };
  }
  return writeItem(storage, NOTES_KEY, serializeNotes(state));
}

/* ---------------------------------------------------------------------------- settings */

export type EditorFont = 'mono' | 'sans';
export type EditorSize = 's' | 'm' | 'l';

/** View preferences. Never contains note text. */
export interface NotepadSettings {
  font: EditorFont;
  size: EditorSize;
  wrap: boolean;
  autoSave: boolean;
  /** The Tab key inserts spaces instead of moving focus (Esc, then Tab, still leaves). */
  tabIndents: boolean;
}

export const DEFAULT_SETTINGS: NotepadSettings = {
  font: 'mono',
  size: 'm',
  wrap: true,
  autoSave: true,
  tabIndents: false,
};

export function parseSettings(raw: string | null): NotepadSettings {
  if (raw === null) return DEFAULT_SETTINGS;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_SETTINGS;
  }
  if (!isRecord(data)) return DEFAULT_SETTINGS;
  const flag = (key: keyof NotepadSettings, fallback: boolean) =>
    typeof data[key] === 'boolean' ? data[key] : fallback;
  return {
    font: data.font === 'sans' || data.font === 'mono' ? data.font : DEFAULT_SETTINGS.font,
    size: data.size === 's' || data.size === 'm' || data.size === 'l' ? data.size : 'm',
    wrap: flag('wrap', DEFAULT_SETTINGS.wrap),
    autoSave: flag('autoSave', DEFAULT_SETTINGS.autoSave),
    tabIndents: flag('tabIndents', DEFAULT_SETTINGS.tabIndents),
  };
}

/* --------------------------------------------------------------------------- workspace */

export interface Workspace {
  notes: NotesState;
  settings: NotepadSettings;
  /** Id counter for the next new tab (`n<nextId>`). */
  nextId: number;
  /** Notes stored earlier that are not open because auto-save is off (offered to restore). */
  unrestored: StoredNotes | null;
}

/**
 * The notepad as it opens: stored notes when auto-save is on, otherwise a blank "Untitled 1"
 * (with any stored copy kept aside, so turning auto-save back on never overwrites it unseen).
 */
export function loadWorkspace(storage: StorageLike | null): Workspace {
  const settings = parseSettings(readItem(storage, SETTINGS_KEY));
  const stored = parseNotes(readItem(storage, NOTES_KEY));
  let nextId = 1;
  const makeId = () => `n${String(nextId++)}`;
  const blank = createNotes(makeId());
  if (!stored || !settings.autoSave) {
    return { notes: blank, settings, nextId, unrestored: settings.autoSave ? null : stored };
  }
  const { state } = mergeTabs(blank, storedToTabs(stored, makeId), stored.activeIndex);
  return { notes: state, settings, nextId, unrestored: null };
}

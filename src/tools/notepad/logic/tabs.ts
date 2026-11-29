import { sanitizeFileName } from '@/utils/files';

import type { Eol } from './text';

export const MAX_TABS = 20;
export const MAX_TITLE_LENGTH = 80;
const UNTITLED = 'Untitled';

export interface NoteTab {
  readonly id: string;
  readonly title: string;
  /** Always LF line endings (see `withEol` for saving). */
  readonly text: string;
  readonly eol: Eol;
  /** Name of the file on disk this tab is linked to (opened from or saved to), or null. */
  readonly fileName: string | null;
  /** The text as last opened, saved or downloaded; null if it never left the browser. */
  readonly savedText: string | null;
}

export type Tabs = readonly [NoteTab, ...NoteTab[]];

export interface NotesState {
  readonly tabs: Tabs;
  readonly activeId: string;
}

export type NewTab = Partial<Omit<NoteTab, 'id'>> & { readonly id: string };

function blankTab(id: string, title: string): NoteTab {
  return { id, title, text: '', eol: 'lf', fileName: null, savedText: null };
}

/** "Untitled N" with the smallest N not already used by an open tab. */
export function untitledTitle(tabs: readonly NoteTab[]): string {
  const used = new Set(tabs.map((tab) => tab.title));
  let n = 1;
  while (used.has(`${UNTITLED} ${String(n)}`)) n += 1;
  return `${UNTITLED} ${String(n)}`;
}

export function createNotes(id: string): NotesState {
  return { tabs: [blankTab(id, untitledTitle([]))], activeId: id };
}

export function activeTab(state: NotesState): NoteTab {
  return state.tabs.find((tab) => tab.id === state.activeId) ?? state.tabs[0];
}

export function canAddTab(state: NotesState): boolean {
  return state.tabs.length < MAX_TABS;
}

/** Text that would be lost if the tab were closed: never saved to a file, or changed since. */
export function isDirty(tab: NoteTab): boolean {
  return tab.savedText === null ? tab.text !== '' : tab.text !== tab.savedText;
}

/** A blank tab nobody has touched — a file opened now replaces it instead of adding a tab. */
export function isBlank(tab: NoteTab): boolean {
  return tab.text === '' && tab.fileName === null && tab.savedText === null;
}

/** The workspace as a first visit shows it: nothing worth storing. */
export function isPristine(state: NotesState): boolean {
  const [only, ...rest] = state.tabs;
  return rest.length === 0 && isBlank(only) && only.title === untitledTitle([]);
}

function mapTab(state: NotesState, id: string, update: (tab: NoteTab) => NoteTab): NotesState {
  const [first, ...rest] = state.tabs;
  const tabs: Tabs = [
    first.id === id ? update(first) : first,
    ...rest.map((tab) => (tab.id === id ? update(tab) : tab)),
  ];
  return { ...state, tabs };
}

/** Add a tab after the active one and select it. Unchanged at MAX_TABS. */
export function addTab(state: NotesState, init: NewTab): NotesState {
  if (!canAddTab(state)) return state;
  const tab: NoteTab = {
    ...blankTab(init.id, init.title ?? untitledTitle(state.tabs)),
    ...init,
  };
  const at = state.tabs.findIndex((existing) => existing.id === state.activeId) + 1;
  const [first, ...rest] = state.tabs;
  const tabs: Tabs =
    at === 0
      ? [first, ...rest, tab]
      : [first, ...rest.slice(0, at - 1), tab, ...rest.slice(at - 1)];
  return { tabs, activeId: tab.id };
}

/** Replace a tab's contents in place (e.g. a file opened into a blank tab). */
export function replaceTab(state: NotesState, id: string, init: Partial<Omit<NoteTab, 'id'>>) {
  return mapTab(state, id, (tab) => ({ ...tab, ...init }));
}

/**
 * Close a tab; the neighbour to its right (else left) becomes active. Closing the last tab
 * leaves a fresh blank one with `replacementId`.
 */
export function closeTab(state: NotesState, id: string, replacementId: string): NotesState {
  const index = state.tabs.findIndex((tab) => tab.id === id);
  if (index === -1) return state;
  const [first, ...rest] = state.tabs.filter((tab) => tab.id !== id);
  if (!first) return createNotes(replacementId);
  const tabs: Tabs = [first, ...rest];
  if (state.activeId !== id) return { tabs, activeId: state.activeId };
  const neighbour = tabs[Math.min(index, tabs.length - 1)] ?? first;
  return { tabs, activeId: neighbour.id };
}

export function selectTab(state: NotesState, id: string): NotesState {
  return state.tabs.some((tab) => tab.id === id) ? { ...state, activeId: id } : state;
}

/** Tidy a tab title: single spaces, at most MAX_TITLE_LENGTH characters; '' if nothing is left. */
export function cleanTitle(title: string): string {
  return Array.from(title.replace(/\s+/g, ' ').trim()).slice(0, MAX_TITLE_LENGTH).join('').trim();
}

/** Rename a tab; a blank name keeps the old one. */
export function renameTab(state: NotesState, id: string, title: string): NotesState {
  const cleaned = cleanTitle(title);
  return cleaned === '' ? state : mapTab(state, id, (tab) => ({ ...tab, title: cleaned }));
}

export function updateText(state: NotesState, id: string, text: string): NotesState {
  return mapTab(state, id, (tab) => (tab.text === text ? tab : { ...tab, text }));
}

/** Record a successful save, download or open of `savedText`. */
export function markSaved(
  state: NotesState,
  id: string,
  saved: { savedText: string; fileName?: string | null; title?: string },
): NotesState {
  return mapTab(state, id, (tab) => ({
    ...tab,
    savedText: saved.savedText,
    fileName: saved.fileName === undefined ? tab.fileName : saved.fileName,
    title: saved.title === undefined ? tab.title : cleanTitle(saved.title) || tab.title,
  }));
}

/**
 * Download name for a tab: its title made file-safe, with `.txt` added unless the title already
 * ends in an extension ("notes.md" stays, "Report v1.2" becomes "Report v1.2.txt").
 */
export function downloadName(title: string): string {
  const safe = sanitizeFileName(title, UNTITLED);
  return /\.[A-Za-z][A-Za-z0-9]{0,9}$/.test(safe) ? safe : `${safe}.txt`;
}

/**
 * Bring notes stored earlier back into the workspace without losing anything open now: they
 * replace an untouched workspace, otherwise they are added after the open tabs (up to MAX_TABS).
 */
export function mergeTabs(
  state: NotesState,
  incoming: readonly NewTab[],
  activeIndex: number,
): { state: NotesState; added: number; dropped: number } {
  if (incoming.length === 0) return { state, added: 0, dropped: 0 };
  const replacing = isPristine(state);
  const room = replacing ? MAX_TABS : MAX_TABS - state.tabs.length;
  const kept = incoming.slice(0, Math.max(0, room));
  const restored = kept.map((init) => ({ ...blankTab(init.id, ''), ...init }));
  const combined: readonly NoteTab[] = replacing ? restored : [...state.tabs, ...restored];
  const [first, ...rest] = combined;
  if (!first) return { state, added: 0, dropped: incoming.length };
  const active = replacing ? (restored[activeIndex] ?? first) : activeTab(state);
  return {
    state: { tabs: [first, ...rest], activeId: active.id },
    added: kept.length,
    dropped: incoming.length - kept.length,
  };
}

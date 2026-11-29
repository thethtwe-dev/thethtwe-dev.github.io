import { describe, expect, it } from 'vitest';

import {
  activeTab,
  addTab,
  canAddTab,
  closeTab,
  createNotes,
  downloadName,
  isDirty,
  isPristine,
  markSaved,
  MAX_TABS,
  mergeTabs,
  type NotesState,
  renameTab,
  replaceTab,
  selectTab,
  untitledTitle,
  updateText,
} from './tabs';

const titles = (state: NotesState) => state.tabs.map((tab) => tab.title);

function three(): NotesState {
  let state = createNotes('a');
  state = addTab(state, { id: 'b' });
  state = addTab(state, { id: 'c' });
  return state;
}

describe('tab state', () => {
  it('starts with one blank "Untitled 1" tab', () => {
    const state = createNotes('a');
    expect(titles(state)).toEqual(['Untitled 1']);
    expect(activeTab(state).id).toBe('a');
    expect(isPristine(state)).toBe(true);
  });

  it('adds tabs after the active one with the lowest free "Untitled" number', () => {
    let state = three();
    expect(titles(state)).toEqual(['Untitled 1', 'Untitled 2', 'Untitled 3']);
    expect(state.activeId).toBe('c');
    state = closeTab(state, 'b', 'x');
    state = selectTab(state, 'a');
    state = addTab(state, { id: 'd' });
    expect(titles(state)).toEqual(['Untitled 1', 'Untitled 2', 'Untitled 3']);
    expect(state.tabs.map((tab) => tab.id)).toEqual(['a', 'd', 'c']);
    expect(untitledTitle([])).toBe('Untitled 1');
  });

  it('stops at MAX_TABS', () => {
    let state = createNotes('t0');
    for (let i = 1; i < MAX_TABS + 3; i += 1) state = addTab(state, { id: `t${String(i)}` });
    expect(state.tabs).toHaveLength(MAX_TABS);
    expect(canAddTab(state)).toBe(false);
  });

  it('closes tabs, activating the right-hand neighbour (else the left)', () => {
    let state = selectTab(three(), 'b');
    state = closeTab(state, 'b', 'x');
    expect(state.activeId).toBe('c');
    state = closeTab(state, 'c', 'x');
    expect(state.activeId).toBe('a');
    state = addTab(state, { id: 'd' });
    state = closeTab(selectTab(state, 'd'), 'a', 'x');
    expect(state.activeId).toBe('d');
  });

  it('keeps a fresh blank tab when the last one closes', () => {
    const state = closeTab(updateText(createNotes('a'), 'a', 'hello'), 'a', 'z');
    expect(state.tabs).toEqual([
      expect.objectContaining({ id: 'z', title: 'Untitled 1', text: '' }),
    ]);
    expect(state.activeId).toBe('z');
  });

  it('renames with tidy whitespace and ignores blank names', () => {
    let state = renameTab(createNotes('a'), 'a', '  Shopping   list ');
    expect(titles(state)).toEqual(['Shopping list']);
    state = renameTab(state, 'a', '   ');
    expect(titles(state)).toEqual(['Shopping list']);
    state = renameTab(state, 'a', 'x'.repeat(200));
    expect(activeTab(state).title).toHaveLength(80);
    expect(isPristine(state)).toBe(false);
  });

  it('tracks unsaved text', () => {
    let state = updateText(createNotes('a'), 'a', 'draft');
    expect(isDirty(activeTab(state))).toBe(true);
    state = markSaved(state, 'a', {
      savedText: 'draft',
      fileName: 'draft.txt',
      title: 'draft.txt',
    });
    expect(activeTab(state)).toMatchObject({ fileName: 'draft.txt', title: 'draft.txt' });
    expect(isDirty(activeTab(state))).toBe(false);
    state = updateText(state, 'a', 'draft 2');
    expect(isDirty(activeTab(state))).toBe(true);
    expect(isDirty(activeTab(updateText(state, 'a', '')))).toBe(true);
    expect(isDirty(activeTab(createNotes('b')))).toBe(false);
  });

  it('replaces a tab in place', () => {
    const state = replaceTab(createNotes('a'), 'a', { title: 'a.txt', text: 'x', eol: 'crlf' });
    expect(activeTab(state)).toMatchObject({ id: 'a', title: 'a.txt', text: 'x', eol: 'crlf' });
  });
});

describe('downloadName', () => {
  it('adds .txt unless the title already has an extension', () => {
    expect(downloadName('Untitled 1')).toBe('Untitled 1.txt');
    expect(downloadName('notes.md')).toBe('notes.md');
    expect(downloadName('Report v1.2')).toBe('Report v1.2.txt');
    expect(downloadName('a/b: c?')).toBe('a-b- c-.txt');
    expect(downloadName('...')).toBe('Untitled.txt');
  });
});

describe('mergeTabs', () => {
  const incoming = [
    { id: 'r1', title: 'One', text: 'first' },
    { id: 'r2', title: 'Two', text: 'second' },
  ];

  it('replaces an untouched workspace, keeping the stored active tab', () => {
    const { state, added } = mergeTabs(createNotes('a'), incoming, 1);
    expect(titles(state)).toEqual(['One', 'Two']);
    expect(state.activeId).toBe('r2');
    expect(added).toBe(2);
  });

  it('appends to a workspace in use, up to the tab limit', () => {
    const busy = updateText(createNotes('a'), 'a', 'keep me');
    const { state } = mergeTabs(busy, incoming, 0);
    expect(titles(state)).toEqual(['Untitled 1', 'One', 'Two']);
    expect(state.activeId).toBe('a');

    let full = busy;
    for (let i = 1; i < MAX_TABS - 1; i += 1) full = addTab(full, { id: `t${String(i)}` });
    const capped = mergeTabs(full, incoming, 0);
    expect(capped.state.tabs).toHaveLength(MAX_TABS);
    expect(capped).toMatchObject({ added: 1, dropped: 1 });
  });
});

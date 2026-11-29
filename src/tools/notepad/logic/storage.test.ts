import { describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_SETTINGS,
  isQuotaError,
  NOTES_KEY,
  parseNotes,
  parseSettings,
  saveNotes,
  serializeNotes,
  type StorageLike,
  storedToTabs,
  writeItem,
} from './storage';
import { addTab, createNotes, renameTab, selectTab, updateText } from './tabs';

function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe('notes round trip', () => {
  it('stores titles, text and line endings and restores the active tab', () => {
    let state = updateText(createNotes('a'), 'a', 'first\nnote');
    state = addTab(state, { id: 'b', title: 'Win file', text: 'x', eol: 'crlf' });
    state = selectTab(state, 'b');
    const stored = parseNotes(serializeNotes(state));
    expect(stored).toEqual({
      activeIndex: 1,
      notes: [
        { title: 'Untitled 1', text: 'first\nnote', eol: 'lf' },
        { title: 'Win file', text: 'x', eol: 'crlf' },
      ],
    });
    let n = 0;
    expect(
      storedToTabs(stored ?? { notes: [], activeIndex: 0 }, () => `id${String((n += 1))}`),
    ).toEqual([
      { id: 'id1', title: 'Untitled 1', text: 'first\nnote', eol: 'lf' },
      { id: 'id2', title: 'Win file', text: 'x', eol: 'crlf' },
    ]);
  });
});

describe('parseNotes falls back safely on corrupted data', () => {
  it.each([
    ['nothing stored', null],
    ['invalid JSON', '{"version":1,'],
    ['a different version', '{"version":99,"notes":[{"text":"a"}]}'],
    ['not an object', '"hello"'],
    ['no notes array', '{"version":1,"notes":"x"}'],
    ['only invalid notes', '{"version":1,"notes":[1,null,{"title":"x"}]}'],
  ])('%s → null', (_, raw) => {
    expect(parseNotes(raw)).toBeNull();
  });

  it('keeps the valid notes and repairs the rest', () => {
    const raw = JSON.stringify({
      version: 1,
      activeIndex: 42,
      notes: [{ text: 'a\r\nb', title: '  ', eol: 'weird' }, 'junk', { text: 'c', title: 'C' }],
    });
    expect(parseNotes(raw)).toEqual({
      activeIndex: 1,
      notes: [
        { title: 'Untitled 1', text: 'a\nb', eol: 'lf' },
        { title: 'C', text: 'c', eol: 'lf' },
      ],
    });
  });
});

describe('saveNotes', () => {
  it('writes a workspace in use and removes the copy when it is untouched again', () => {
    const storage = memoryStorage();
    expect(saveNotes(storage, renameTab(createNotes('a'), 'a', 'Ideas'))).toEqual({ ok: true });
    expect(storage.data.has(NOTES_KEY)).toBe(true);
    expect(saveNotes(storage, createNotes('z'))).toEqual({ ok: true });
    expect(storage.data.has(NOTES_KEY)).toBe(false);
  });

  it('reports a full or missing storage instead of throwing', () => {
    const full = memoryStorage();
    vi.spyOn(full, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(saveNotes(full, updateText(createNotes('a'), 'a', 'x'))).toEqual({
      ok: false,
      reason: 'quota',
    });
    expect(writeItem(null, NOTES_KEY, 'x')).toEqual({ ok: false, reason: 'unavailable' });
    expect(saveNotes(null, createNotes('a'))).toEqual({ ok: false, reason: 'unavailable' });
    expect(isQuotaError(new DOMException('x', 'NS_ERROR_DOM_QUOTA_REACHED'))).toBe(true);
    expect(isQuotaError(new Error('QuotaExceededError'))).toBe(false);
  });
});

describe('parseSettings', () => {
  it('uses defaults for missing, invalid or corrupted values', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('nope')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('[]')).toEqual(DEFAULT_SETTINGS);
    expect(
      parseSettings('{"font":"sans","size":"xl","wrap":false,"autoSave":"no","tabIndents":true}'),
    ).toEqual({ font: 'sans', size: 'm', wrap: false, autoSave: true, tabIndents: true });
  });
});

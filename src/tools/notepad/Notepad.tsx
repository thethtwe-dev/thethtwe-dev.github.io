import {
  type ChangeEvent,
  type KeyboardEvent,
  type SyntheticEvent,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Alert, type AlertVariant } from '@/components/ui/Alert';
import { cn } from '@/utils/cn';
import { downloadText } from '@/utils/download';
import { formatBytes } from '@/utils/format';
import { graphemes } from '@/utils/segment';

import { browserStorage } from './browserStorage';
import { Editor } from './components/Editor';
import { FindBar } from './components/FindBar';
import { StatusBar } from './components/StatusBar';
import { StoragePanel } from './components/StoragePanel';
import { TabBar } from './components/TabBar';
import { Toolbar, ViewOptions } from './components/Toolbar';
import { insertText } from './editing';
import {
  fileErrorMessage,
  hasFilePickers,
  pickFileToOpen,
  pickFileToSave,
  TEXT_EXTENSIONS,
  writeFile,
} from './fileAccess';
import { useArmed } from './hooks/useArmed';
import { useAutoSave } from './hooks/useAutoSave';
import { decodeTextFile, fileTooLarge, MAX_FILE_BYTES } from './logic/decode';
import {
  currentMatchIndex,
  findMatches,
  nextMatchIndex,
  previousMatchIndex,
  replaceAllMatches,
  type SearchOptions,
  type SearchResult,
  type Selection,
} from './logic/search';
import {
  loadWorkspace,
  NOTES_KEY,
  type NotepadSettings,
  readItem,
  removeItem,
  SETTINGS_KEY,
  storedToTabs,
  writeItem,
} from './logic/storage';
import {
  activeTab,
  addTab,
  canAddTab,
  closeTab,
  createNotes,
  downloadName,
  isBlank,
  isDirty,
  markSaved,
  mergeTabs,
  type NoteTab,
  type NotesState,
  renameTab,
  replaceTab,
  selectTab,
  updateText,
} from './logic/tabs';
import { cursorPosition, documentStats, withEol } from './logic/text';

const NO_SEARCH: SearchResult = { matches: [], truncated: false };
const INDENT = '    ';
const MAX_FIND_PREFILL = 200;

interface Notice {
  variant: AlertVariant;
  text: string;
}

interface TabView {
  selection: Selection;
  scrollTop: number;
  scrollLeft: number;
}

/**
 * Notepad — a plain-text, multi-tab scratchpad. Notes auto-save to this browser only (switchable
 * off, two-click wipe); files open and save locally (in place where the File System Access API
 * exists, otherwise via <input type="file"> and downloads).
 */
export default function Notepad() {
  const [storage] = useState(browserStorage);
  const [initial] = useState(() => loadWorkspace(storage));
  const [notes, setNotes] = useState<NotesState>(initial.notes);
  const [settings, setSettings] = useState<NotepadSettings>(initial.settings);
  const [unrestored, setUnrestored] = useState(initial.unrestored);
  const [storedCopy, setStoredCopy] = useState(initial.unrestored !== null);
  const [selection, setSelection] = useState<Selection>({ start: 0, end: 0 });
  const [findOpen, setFindOpen] = useState(false);
  const [findFocus, setFindFocus] = useState(0);
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [searchOptions, setSearchOptions] = useState<SearchOptions>({
    caseSensitive: false,
    wholeWord: false,
  });
  const [zen, setZen] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const nextId = useRef(initial.nextId);
  const handles = useRef(new Map<string, FileSystemFileHandle>());
  const views = useRef(new Map<string, TabView>());
  const pendingSelection = useRef<Selection | null>(null);
  const focusEditorOnSwitch = useRef(false);
  const escapePressed = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const findInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { armedKey, confirm: armOrConfirm, disarm } = useArmed();
  const saveResult = useAutoSave(notes, settings.autoSave, storage);

  const active = activeTab(notes);
  /** Linked to a file on disk (only tabs with a file handle get a fileName). */
  const linked = active.fileName !== null;

  /* ------------------------------------------------------------------ derived values */

  const deferredText = useDeferredValue(active.text);
  const stats = useMemo(() => documentStats(deferredText), [deferredText]);
  const deferredSelected = useDeferredValue(active.text.slice(selection.start, selection.end));
  const selectedCount = useMemo(() => graphemes(deferredSelected).length, [deferredSelected]);
  const position = cursorPosition(active.text, selection.start);

  const search = useMemo(
    () => (findOpen ? findMatches(active.text, query, searchOptions) : NO_SEARCH),
    [findOpen, active.text, query, searchOptions],
  );
  const currentIndex = currentMatchIndex(search.matches, selection);
  const currentMatch = search.matches[currentIndex] ?? null;

  const quotaFull = saveResult?.ok === false && saveResult.reason === 'quota';
  const persistence =
    storage === null
      ? 'Not saved (storage blocked)'
      : !settings.autoSave
        ? 'Auto-save off'
        : saveResult?.ok === false
          ? quotaFull
            ? 'Not saved: storage full'
            : 'Not saved locally'
          : 'Saved locally';

  /* ------------------------------------------------------------------------- effects */

  // Put the caret back where it was in a tab, and apply selections set before a re-render.
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const view = views.current.get(notes.activeId);
    if (view) {
      textarea.setSelectionRange(view.selection.start, view.selection.end);
      textarea.scrollTop = view.scrollTop;
      textarea.scrollLeft = view.scrollLeft;
    }
    if (focusEditorOnSwitch.current) {
      focusEditorOnSwitch.current = false;
      textarea.focus({ preventScroll: true });
    }
  }, [notes.activeId]);

  useLayoutEffect(() => {
    const target = pendingSelection.current;
    if (!target) return;
    pendingSelection.current = null;
    textareaRef.current?.setSelectionRange(target.start, target.end);
  }, [notes]);

  // Ready to type on desktop (no on-screen keyboard popping up on phones).
  useEffect(() => {
    if (window.matchMedia('(pointer: fine)').matches) {
      textareaRef.current?.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    if (notice?.variant !== 'success') return;
    const timer = window.setTimeout(() => {
      setNotice(null);
    }, 4000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [notice]);

  useEffect(() => {
    if (!zen) return;
    document.documentElement.classList.add('overflow-hidden');
    return () => {
      document.documentElement.classList.remove('overflow-hidden');
    };
  }, [zen]);

  // Warn before leaving only when text would really be lost.
  const atRisk = (!settings.autoSave || saveResult?.ok === false) && notes.tabs.some(isDirty);
  useEffect(() => {
    if (!atRisk) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [atRisk]);

  /* ------------------------------------------------------------------------- helpers */

  function makeId(): string {
    const id = `n${String(nextId.current)}`;
    nextId.current += 1;
    return id;
  }

  function rememberView() {
    const textarea = textareaRef.current;
    if (!textarea) return;
    views.current.set(active.id, {
      selection,
      scrollTop: textarea.scrollTop,
      scrollLeft: textarea.scrollLeft,
    });
  }

  /** Switch the workspace (tab change, open, close…) keeping each tab's caret and scroll. */
  function switchTo(next: NotesState, { focus = true } = {}) {
    if (next.activeId !== notes.activeId) {
      rememberView();
      focusEditorOnSwitch.current = focus;
      setSelection(views.current.get(next.activeId)?.selection ?? { start: 0, end: 0 });
    }
    setNotes(next);
  }

  function updateSettings(patch: Partial<NotepadSettings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    writeItem(storage, SETTINGS_KEY, JSON.stringify(next));
  }

  function selectRange(range: Selection) {
    textareaRef.current?.setSelectionRange(range.start, range.end);
    setSelection(range);
  }

  /**
   * Replace part of the active note through the browser's editing pipeline (so ⌘Z undoes it),
   * falling back to a state update. Focus returns to wherever it was (e.g. the find bar).
   */
  function applyEdit(start: number, end: number, insert: string, after: Selection) {
    const textarea = textareaRef.current;
    const returnFocus = document.activeElement;
    const native = textarea !== null && insertText(textarea, start, end, insert);
    if (native) {
      textarea.setSelectionRange(after.start, after.end);
    } else {
      const next = active.text.slice(0, start) + insert + active.text.slice(end);
      setNotes((state) => updateText(state, active.id, next));
      pendingSelection.current = after;
    }
    setSelection(after);
    if (returnFocus instanceof HTMLElement && returnFocus !== textarea) {
      returnFocus.focus({ preventScroll: true });
    }
  }

  /* --------------------------------------------------------------------- tabs & text */

  function handleTextChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    setNotes((state) => updateText(state, active.id, value));
    setSelection({ start: selectionStart, end: selectionEnd });
  }

  function handleSelect(event: SyntheticEvent<HTMLTextAreaElement>) {
    const { selectionStart, selectionEnd } = event.currentTarget;
    if (selectionStart !== selection.start || selectionEnd !== selection.end) {
      setSelection({ start: selectionStart, end: selectionEnd });
    }
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Escape') {
      escapePressed.current = true;
      return;
    }
    const escaped = escapePressed.current;
    if (event.key !== 'Shift') escapePressed.current = false;
    if (
      event.key === 'Tab' &&
      settings.tabIndents &&
      !escaped &&
      !event.shiftKey &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      event.preventDefault();
      const caret = selection.start + INDENT.length;
      applyEdit(selection.start, selection.end, INDENT, { start: caret, end: caret });
    }
  }

  function handleAddTab() {
    if (!canAddTab(notes)) return;
    switchTo(addTab(notes, { id: makeId() }));
  }

  function handleCloseTab(id: string) {
    const tab = notes.tabs.find((candidate) => candidate.id === id);
    if (!tab) return;
    if (isDirty(tab) && !armOrConfirm(`close:${id}`)) return;
    handles.current.delete(id);
    views.current.delete(id);
    switchTo(closeTab(notes, id, makeId()), { focus: false });
  }

  /* ---------------------------------------------------------------------- open & save */

  async function loadFile(file: File, handle: FileSystemFileHandle | null) {
    if (fileTooLarge(file.size)) {
      setNotice({
        variant: 'danger',
        text: `${file.name} is ${formatBytes(file.size)}; Notepad opens files up to ${formatBytes(MAX_FILE_BYTES)}.`,
      });
      return;
    }
    const decoded = decodeTextFile(new Uint8Array(await file.arrayBuffer()));
    if (!decoded.ok) {
      setNotice({ variant: 'danger', text: `Couldn’t open ${file.name}: ${decoded.error}` });
      return;
    }
    const fields: Partial<Omit<NoteTab, 'id'>> = {
      title: file.name,
      text: decoded.text,
      eol: decoded.eol,
      fileName: handle ? file.name : null,
      savedText: decoded.text,
    };
    const reuse = isBlank(active) && !handles.current.has(active.id);
    const id = reuse ? active.id : makeId();
    if (handle) handles.current.set(id, handle);
    views.current.delete(id);
    if (reuse) {
      setSelection({ start: 0, end: 0 });
      pendingSelection.current = { start: 0, end: 0 };
      setNotes(replaceTab(notes, id, fields));
    } else {
      switchTo(addTab(notes, { id, ...fields }));
    }
    setNotice(decoded.warning ? { variant: 'warning', text: decoded.warning } : null);
  }

  async function handleOpen() {
    setNotice(null);
    if (!isBlank(active) && !canAddTab(notes)) {
      setNotice({ variant: 'warning', text: 'Close a note first — up to 20 can be open.' });
      return;
    }
    if (!hasFilePickers()) {
      fileInputRef.current?.click();
      return;
    }
    try {
      const handle = await pickFileToOpen();
      if (!handle) return;
      for (const [id, existing] of handles.current) {
        if (await existing.isSameEntry(handle)) {
          switchTo(selectTab(notes, id));
          setNotice({ variant: 'info', text: `${handle.name} is already open.` });
          return;
        }
      }
      await loadFile(await handle.getFile(), handle);
    } catch (error) {
      setNotice({ variant: 'danger', text: `Couldn’t open the file: ${fileErrorMessage(error)}` });
    }
  }

  async function handleSave(saveAs: boolean) {
    setNotice(null);
    const tab = active;
    const output = withEol(tab.text, tab.eol);
    try {
      let handle = saveAs ? null : (handles.current.get(tab.id) ?? null);
      if (!handle && saveAs && hasFilePickers()) {
        handle = await pickFileToSave(downloadName(tab.title));
        if (!handle) return;
      }
      if (!handle) {
        const name = downloadName(tab.title);
        downloadText(output, name);
        setNotes((state) => markSaved(state, tab.id, { savedText: tab.text }));
        setNotice({ variant: 'success', text: `Downloaded ${name}.` });
        return;
      }
      await writeFile(handle, output);
      handles.current.set(tab.id, handle);
      const { name } = handle;
      setNotes((state) =>
        markSaved(state, tab.id, { savedText: tab.text, fileName: name, title: name }),
      );
      setNotice({ variant: 'success', text: `Saved ${name}.` });
    } catch (error) {
      setNotice({ variant: 'danger', text: `Couldn’t save: ${fileErrorMessage(error)}` });
    }
  }

  /* ----------------------------------------------------------------- find & replace */

  function openFind() {
    const selected = active.text.slice(selection.start, selection.end);
    if (selected !== '' && !selected.includes('\n') && selected.length <= MAX_FIND_PREFILL) {
      setQuery(selected);
    }
    setFindOpen(true);
    setFindFocus((n) => n + 1);
  }

  function closeFind() {
    setFindOpen(false);
    textareaRef.current?.focus();
  }

  function goToMatch(index: number) {
    const match = search.matches[index];
    if (match) selectRange(match);
  }

  function replaceCurrent() {
    if (!currentMatch) return;
    const caret = currentMatch.start + replacement.length;
    applyEdit(currentMatch.start, currentMatch.end, replacement, { start: caret, end: caret });
  }

  function replaceAll() {
    const result = replaceAllMatches(active.text, query, searchOptions, replacement);
    if (result.count === 0) return;
    const caret = Math.min(selection.start, result.text.length);
    applyEdit(0, active.text.length, result.text, { start: caret, end: caret });
    setNotice({
      variant: 'success',
      text: `Replaced ${String(result.count)} match${result.count === 1 ? '' : 'es'}.`,
    });
  }

  /* ---------------------------------------------------------------- saving settings */

  function restoreStored() {
    if (!unrestored) return;
    const merged = mergeTabs(notes, storedToTabs(unrestored, makeId), unrestored.activeIndex);
    switchTo(merged.state, { focus: false });
    setUnrestored(null);
    if (merged.dropped > 0) {
      setNotice({
        variant: 'warning',
        text: `${String(merged.dropped)} saved note(s) didn’t fit — up to 20 notes can be open.`,
      });
    }
  }

  function handleAutoSaveChange(on: boolean) {
    if (on) {
      restoreStored();
      setStoredCopy(false);
    } else {
      setStoredCopy(readItem(storage, NOTES_KEY) !== null);
    }
    updateSettings({ autoSave: on });
  }

  function deleteStoredCopy() {
    removeItem(storage, NOTES_KEY);
    setStoredCopy(false);
    setUnrestored(null);
    setNotice({ variant: 'success', text: 'Deleted the copy saved in this browser.' });
  }

  function clearSavedNotes() {
    if (!armOrConfirm('clear')) return;
    removeItem(storage, NOTES_KEY);
    handles.current.clear();
    views.current.clear();
    setNotes(createNotes(makeId()));
    setSelection({ start: 0, end: 0 });
    setUnrestored(null);
    setStoredCopy(false);
    setNotice({ variant: 'success', text: 'All notes were deleted from this browser.' });
  }

  /* ---------------------------------------------------------------------- shortcuts */

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.metaKey || event.ctrlKey) && !event.altKey) {
      const key = event.key.toLowerCase();
      if (key === 'f' || key === 's' || key === 'o') {
        event.preventDefault();
        disarm();
        if (key === 'f') openFind();
        else if (key === 's') void handleSave(event.shiftKey);
        else void handleOpen();
        return;
      }
    }
    if (event.key === 'Escape' && zen && !event.defaultPrevented) setZen(false);
  }

  const closeArmedId = armedKey?.startsWith('close:') ? armedKey.slice('close:'.length) : null;

  return (
    <div
      onKeyDown={handleKeyDown}
      className={cn(
        'flex flex-col gap-3',
        zen && 'fixed inset-0 z-50 bg-canvas p-3 sm:px-8 sm:py-6',
      )}
    >
      <TabBar
        tabs={notes.tabs}
        activeId={notes.activeId}
        canAdd={canAddTab(notes)}
        closeArmedId={closeArmedId}
        onSelect={(id) => {
          switchTo(selectTab(notes, id));
        }}
        onAdd={handleAddTab}
        onClose={handleCloseTab}
        onRename={(id, title) => {
          setNotes((state) => renameTab(state, id, title));
        }}
      />
      <Toolbar
        linked={linked}
        findOpen={findOpen}
        zen={zen}
        text={active.text}
        onOpen={() => void handleOpen()}
        onSave={() => void handleSave(false)}
        onSaveAs={() => void handleSave(true)}
        onToggleFind={() => {
          if (findOpen) closeFind();
          else openFind();
        }}
        onToggleZen={() => {
          setZen((on) => !on);
          textareaRef.current?.focus({ preventScroll: true });
        }}
      />
      {!zen && (
        <ViewOptions
          font={settings.font}
          size={settings.size}
          wrap={settings.wrap}
          onFontChange={(font) => {
            updateSettings({ font });
          }}
          onSizeChange={(size) => {
            updateSettings({ size });
          }}
          onWrapChange={(wrap) => {
            updateSettings({ wrap });
          }}
        />
      )}
      {findOpen && (
        <FindBar
          inputRef={findInputRef}
          focusRequest={findFocus}
          query={query}
          onQueryChange={setQuery}
          replacement={replacement}
          onReplacementChange={setReplacement}
          options={searchOptions}
          onOptionsChange={setSearchOptions}
          current={currentMatch ? currentIndex + 1 : 0}
          total={search.matches.length}
          truncated={search.truncated}
          onNext={() => {
            goToMatch(nextMatchIndex(search.matches, selection));
          }}
          onPrevious={() => {
            goToMatch(previousMatchIndex(search.matches, selection));
          }}
          onReplace={replaceCurrent}
          onReplaceAll={replaceAll}
          onClose={closeFind}
        />
      )}
      {notice && (
        <Alert
          variant={notice.variant}
          role={notice.variant === 'danger' ? 'alert' : 'status'}
          className="py-2"
        >
          {notice.text}
        </Alert>
      )}
      <Editor
        key={active.id}
        textareaRef={textareaRef}
        label={`Note text: ${active.title}`}
        text={active.text}
        font={settings.font}
        size={settings.size}
        wrap={settings.wrap}
        fill={zen}
        highlight={findOpen ? currentMatch : null}
        onChange={handleTextChange}
        onSelect={handleSelect}
        onKeyDown={handleEditorKeyDown}
      />
      <StatusBar
        position={position}
        selected={selectedCount}
        stats={stats}
        eol={active.eol}
        fileName={linked ? active.fileName : null}
        unsavedFile={linked && active.text !== active.savedText}
        persistence={persistence}
        persistenceWarning={storage === null || saveResult?.ok === false}
      />
      {!zen && (
        <StoragePanel
          available={storage !== null}
          autoSave={settings.autoSave}
          onAutoSaveChange={handleAutoSaveChange}
          tabIndents={settings.tabIndents}
          onTabIndentsChange={(tabIndents) => {
            updateSettings({ tabIndents });
          }}
          storedCopy={storedCopy}
          canRestore={unrestored !== null}
          onRestore={restoreStored}
          onDeleteStoredCopy={deleteStoredCopy}
          quotaFull={quotaFull}
          clearArmed={armedKey === 'clear'}
          onClear={clearSavedNotes}
        />
      )}
      <input
        ref={fileInputRef}
        type="file"
        hidden
        accept={[...TEXT_EXTENSIONS, 'text/*'].join(',')}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) {
            loadFile(file, null).catch((error: unknown) => {
              setNotice({
                variant: 'danger',
                text: `Couldn’t open the file: ${fileErrorMessage(error)}`,
              });
            });
          }
        }}
      />
    </div>
  );
}

import { Pencil, Plus, X } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { SENSITIVE_FIELD_PROPS } from '@/components/ui/fieldStyles';
import { cn } from '@/utils/cn';

import { MAX_TABS, MAX_TITLE_LENGTH, type NoteTab } from '../logic/tabs';

interface TabBarProps {
  tabs: readonly NoteTab[];
  activeId: string;
  canAdd: boolean;
  /** Tab whose close button is waiting for a confirming second click. */
  closeArmedId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onClose: (id: string) => void;
  onRename: (id: string, title: string) => void;
}

/** Note tabs: click to switch, double-click / F2 / pencil to rename, × to close. */
export function TabBar({
  tabs,
  activeId,
  canAdd,
  closeArmedId,
  onSelect,
  onAdd,
  onClose,
  onRename,
}: TabBarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const cancelled = useRef(false);
  const refocusId = useRef<string | null>(null);
  const tabButtons = useRef(new Map<string, HTMLButtonElement>());
  const listRef = useRef<HTMLUListElement>(null);

  // Keep the active tab visible in the horizontally scrolling strip.
  useLayoutEffect(() => {
    const list = listRef.current;
    const item = tabButtons.current.get(activeId)?.closest('li');
    if (!list || !item) return;
    if (item.offsetLeft < list.scrollLeft) {
      list.scrollLeft = item.offsetLeft;
    } else if (item.offsetLeft + item.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = item.offsetLeft + item.offsetWidth - list.clientWidth;
    }
  }, [activeId, tabs.length]);

  useLayoutEffect(() => {
    if (editingId !== null || refocusId.current === null) return;
    tabButtons.current.get(refocusId.current)?.focus();
    refocusId.current = null;
  }, [editingId]);

  function startRename(tab: NoteTab) {
    cancelled.current = false;
    setDraft(tab.title);
    setEditingId(tab.id);
  }

  function finishRename(id: string) {
    if (!cancelled.current) onRename(id, draft);
    cancelled.current = false;
    setEditingId(null);
  }

  return (
    <div className="flex items-end gap-1 border-b border-border">
      <ul
        ref={listRef}
        aria-label="Open notes"
        className="relative -mb-px flex min-w-0 flex-1 items-end gap-1 overflow-x-auto"
      >
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          const armed = closeArmedId === tab.id;
          const unsavedFile = tab.fileName !== null && tab.text !== tab.savedText;
          return (
            <li
              key={tab.id}
              className={cn(
                'flex shrink-0 items-center rounded-t-lg border border-b-0 pr-1',
                active
                  ? 'border-border bg-surface text-fg'
                  : 'border-transparent text-fg-muted hover:bg-surface-muted hover:text-fg',
              )}
            >
              {editingId === tab.id ? (
                <input
                  {...SENSITIVE_FIELD_PROPS}
                  aria-label={`Rename ${tab.title}`}
                  autoFocus
                  value={draft}
                  maxLength={MAX_TITLE_LENGTH}
                  onFocus={(event) => {
                    event.currentTarget.select();
                  }}
                  onChange={(event) => {
                    setDraft(event.currentTarget.value);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== 'Escape') return;
                    event.preventDefault();
                    event.stopPropagation();
                    cancelled.current = event.key === 'Escape';
                    refocusId.current = tab.id;
                    event.currentTarget.blur();
                  }}
                  onBlur={() => {
                    finishRename(tab.id);
                  }}
                  className="m-1 h-7 w-40 rounded-md border border-accent bg-canvas px-2 text-sm text-fg outline-none"
                />
              ) : (
                <button
                  ref={(element) => {
                    if (element) tabButtons.current.set(tab.id, element);
                    else tabButtons.current.delete(tab.id);
                  }}
                  type="button"
                  aria-current={active ? 'true' : undefined}
                  title={tab.fileName ?? tab.title}
                  onClick={() => {
                    onSelect(tab.id);
                  }}
                  onDoubleClick={() => {
                    startRename(tab);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'F2') return;
                    event.preventDefault();
                    startRename(tab);
                  }}
                  className="flex h-9 max-w-48 items-center gap-1.5 rounded-md pl-3 text-sm"
                >
                  <span className="truncate">{tab.title}</span>
                  {unsavedFile && (
                    <>
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full bg-accent"
                      />
                      <span className="sr-only">(unsaved changes)</span>
                    </>
                  )}
                </button>
              )}
              {active && editingId !== tab.id && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Rename ${tab.title}`}
                  title="Rename (F2)"
                  className="size-7"
                  onClick={() => {
                    startRename(tab);
                  }}
                >
                  <Pencil aria-hidden="true" />
                </Button>
              )}
              <Button
                variant="ghost"
                size={armed ? 'sm' : 'icon-sm'}
                aria-label={
                  armed ? `Discard unsaved text and close ${tab.title}` : `Close ${tab.title}`
                }
                title={armed ? 'Click again to close' : 'Close'}
                className={cn(armed ? 'h-7 px-2 text-danger hover:text-danger' : 'size-7')}
                onClick={() => {
                  onClose(tab.id);
                }}
              >
                {armed ? 'Close?' : <X aria-hidden="true" />}
              </Button>
            </li>
          );
        })}
      </ul>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="New note"
        title={canAdd ? 'New note' : `Up to ${String(MAX_TABS)} notes can be open`}
        disabled={!canAdd}
        className="mb-1"
        onClick={onAdd}
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  );
}

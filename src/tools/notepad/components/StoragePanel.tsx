import { ShieldAlert, Trash2 } from 'lucide-react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Toggle';

interface StoragePanelProps {
  available: boolean;
  autoSave: boolean;
  onAutoSaveChange: (on: boolean) => void;
  tabIndents: boolean;
  onTabIndentsChange: (on: boolean) => void;
  /** Auto-save is off but a copy saved earlier is still in this browser. */
  storedCopy: boolean;
  /** That copy is not open (it can be restored). */
  canRestore: boolean;
  onRestore: () => void;
  onDeleteStoredCopy: () => void;
  quotaFull: boolean;
  clearArmed: boolean;
  onClear: () => void;
}

/** Where notes are kept, and how to stop or wipe that. */
export function StoragePanel({
  available,
  autoSave,
  onAutoSaveChange,
  tabIndents,
  onTabIndentsChange,
  storedCopy,
  canRestore,
  onRestore,
  onDeleteStoredCopy,
  quotaFull,
  clearArmed,
  onClear,
}: StoragePanelProps) {
  return (
    <section
      aria-label="Saving and keyboard"
      className="grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2"
    >
      <div className="flex flex-col gap-3">
        <Toggle
          label="Auto-save in browser"
          description={
            available
              ? 'Keeps your notes on this device (localStorage) between visits. Never uploaded or synced.'
              : 'This browser blocks storage for the site, so notes last only until the tab closes.'
          }
          checked={available && autoSave}
          disabled={!available}
          onCheckedChange={onAutoSaveChange}
        />
        {quotaFull && autoSave && (
          <Alert variant="warning" role="alert">
            Browser storage is full, so recent changes aren’t saved locally. Save the note to a file
            or close large notes.
          </Alert>
        )}
        {storedCopy && !autoSave && (
          <Alert variant="info" title="A copy is still saved in this browser">
            <div className="mt-1 flex flex-wrap gap-2">
              {canRestore && (
                <Button variant="outline" size="sm" onClick={onRestore}>
                  Restore it
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={onDeleteStoredCopy}>
                Delete saved copy
              </Button>
            </div>
          </Alert>
        )}
        <p className="flex items-start gap-1.5 text-xs text-fg-muted">
          <ShieldAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          Don’t keep passwords or other secrets in Notepad — anyone using this browser profile can
          read saved notes.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <Toggle
          label="Tab key inserts spaces"
          description="Off: Tab moves focus as usual. On: press Esc, then Tab, to leave the editor."
          checked={tabIndents}
          onCheckedChange={onTabIndentsChange}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className={clearArmed ? 'border-danger/60 text-danger hover:text-danger' : undefined}
            onClick={onClear}
          >
            <Trash2 aria-hidden="true" />
            {clearArmed ? 'Click again to delete all notes' : 'Clear saved notes'}
          </Button>
          <span role="status" className="text-xs text-fg-muted">
            {clearArmed ? 'Deletes every note open here and saved in this browser.' : ''}
          </span>
        </div>
      </div>
    </section>
  );
}

import { Download, FolderOpen, Maximize2, Minimize2, Save, Search } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { Toggle } from '@/components/ui/Toggle';

import { shortcut } from '../keys';
import type { EditorFont, EditorSize } from '../logic/storage';

interface ToolbarProps {
  /** The active note is linked to a file on disk, so Save writes it in place. */
  linked: boolean;
  findOpen: boolean;
  zen: boolean;
  text: string;
  onOpen: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onToggleFind: () => void;
  onToggleZen: () => void;
}

/** File and edit actions. */
export function Toolbar({
  linked,
  findOpen,
  zen,
  text,
  onOpen,
  onSave,
  onSaveAs,
  onToggleFind,
  onToggleZen,
}: ToolbarProps) {
  return (
    <div
      role="group"
      aria-label="File and edit actions"
      className="flex flex-wrap items-center gap-1.5"
    >
      <Button
        variant="outline"
        size="sm"
        title={`Open a text file (${shortcut('O')})`}
        onClick={onOpen}
      >
        <FolderOpen aria-hidden="true" />
        Open
      </Button>
      <Button
        variant="outline"
        size="sm"
        title={
          linked
            ? `Save to the file on disk (${shortcut('S')})`
            : `Download as a .txt file (${shortcut('S')})`
        }
        onClick={onSave}
      >
        <Save aria-hidden="true" />
        Save
      </Button>
      <Button
        variant="outline"
        size="sm"
        title={`Save as a new file (${shortcut('S', { shift: true })})`}
        onClick={onSaveAs}
      >
        <Download aria-hidden="true" />
        Save as
      </Button>
      <Button
        variant="outline"
        size="sm"
        aria-pressed={findOpen}
        title={`Find & replace (${shortcut('F')})`}
        onClick={onToggleFind}
      >
        <Search aria-hidden="true" />
        Find
      </Button>
      <CopyButton label="Copy all" value={() => text} disabled={text === ''} />
      <Button
        variant={zen ? 'secondary' : 'outline'}
        size="sm"
        aria-pressed={zen}
        title={zen ? 'Exit focus mode (Esc)' : 'Focus mode: hide everything but the editor'}
        className="ml-auto"
        onClick={onToggleZen}
      >
        {zen ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
        {zen ? 'Exit focus' : 'Focus'}
      </Button>
    </div>
  );
}

const FONT_OPTIONS = [
  { value: 'mono', label: 'Mono' },
  { value: 'sans', label: 'Sans' },
] as const satisfies readonly { value: EditorFont; label: string }[];

const SIZE_OPTIONS = [
  { value: 's', label: 'S' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
] as const satisfies readonly { value: EditorSize; label: string }[];

interface ViewOptionsProps {
  font: EditorFont;
  size: EditorSize;
  wrap: boolean;
  onFontChange: (font: EditorFont) => void;
  onSizeChange: (size: EditorSize) => void;
  onWrapChange: (wrap: boolean) => void;
}

/** How the text looks: font, size and word wrap. */
export function ViewOptions({
  font,
  size,
  wrap,
  onFontChange,
  onSizeChange,
  onWrapChange,
}: ViewOptionsProps) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <OptionGroup<EditorFont>
        legend="Font"
        options={FONT_OPTIONS}
        value={font}
        onValueChange={onFontChange}
      />
      <OptionGroup<EditorSize>
        legend="Size"
        options={SIZE_OPTIONS}
        value={size}
        onValueChange={onSizeChange}
      />
      <Toggle
        label="Word wrap"
        checked={wrap}
        onCheckedChange={onWrapChange}
        className="h-8 items-center"
      />
    </div>
  );
}

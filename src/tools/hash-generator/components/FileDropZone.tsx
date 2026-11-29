import { FileText, Upload, X } from 'lucide-react';
import { type DragEvent, useId, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { formatBytes } from '@/utils/format';

interface FileDropZoneProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
  /** Note shown under the drop prompt. */
  hint: string;
}

/**
 * Drag-and-drop zone that is also a keyboard-accessible file picker: the visually hidden
 * `<input type="file">` is labelled by the zone, so Tab + Enter/Space opens the picker.
 */
export function FileDropZone({ file, onFileChange, hint }: FileDropZoneProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) onFileChange(dropped);
  }

  if (file) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted/40 px-4 py-3">
        <FileText aria-hidden="true" className="size-5 shrink-0 text-accent" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-fg">{file.name}</p>
          <p className="font-mono text-xs text-fg-muted">
            {formatBytes(file.size)} · {file.size.toLocaleString('en-US')} bytes
            {file.type ? ` · ${file.type}` : ''}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onFileChange(null);
          }}
        >
          <X aria-hidden="true" />
          Clear file
        </Button>
      </div>
    );
  }

  return (
    <div>
      <input
        id={inputId}
        type="file"
        className="peer sr-only"
        onChange={(event) => {
          const selected = event.currentTarget.files?.[0] ?? null;
          onFileChange(selected);
          event.currentTarget.value = '';
        }}
      />
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => {
          setDragging(false);
        }}
        onDrop={handleDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent',
          dragging
            ? 'border-accent bg-accent/5'
            : 'border-border-strong hover:border-accent/60 hover:bg-surface-muted/40',
        )}
      >
        <Upload aria-hidden="true" className="size-6 text-fg-muted" />
        <span className="text-sm font-medium text-fg">
          Drop a file here or{' '}
          <span className="text-accent underline underline-offset-2">browse</span>
        </span>
        <span className="text-xs text-fg-muted">{hint}</span>
      </label>
    </div>
  );
}

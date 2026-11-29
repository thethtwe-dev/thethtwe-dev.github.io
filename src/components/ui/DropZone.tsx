import { Upload } from 'lucide-react';
import { type DragEvent, type ReactNode, useId, useState } from 'react';

import { cn } from '@/utils/cn';

export interface DropZoneProps {
  /** Called with the chosen or dropped files (never empty). */
  onFiles: (files: File[]) => void;
  /** Main prompt, e.g. "Drop images here or". "browse" is appended. */
  prompt?: ReactNode;
  hint?: ReactNode;
  /** `accept` attribute for the file picker (drops are not filtered — validate in the caller). */
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Drag-and-drop area that is also a keyboard-accessible file picker: the visually hidden
 * `<input type="file">` is labelled by the zone, so Tab then Enter/Space opens the picker.
 */
export function DropZone({
  onFiles,
  prompt = 'Drop a file here or',
  hint,
  accept,
  multiple = false,
  disabled = false,
  className,
}: DropZoneProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const files = Array.from(event.dataTransfer.files);
    const chosen = multiple ? files : files.slice(0, 1);
    if (chosen.length > 0) onFiles(chosen);
  }

  return (
    <div className={className}>
      <input
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="peer sr-only"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          if (files.length > 0) onFiles(files);
          // Allow picking the same file again.
          event.currentTarget.value = '';
        }}
      />
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => {
          setDragging(false);
        }}
        onDrop={handleDrop}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent',
          disabled
            ? 'cursor-not-allowed border-border opacity-60'
            : dragging
              ? 'cursor-pointer border-accent bg-accent/5'
              : 'cursor-pointer border-border-strong hover:border-accent/60 hover:bg-surface-muted/40',
        )}
      >
        <Upload aria-hidden="true" className="size-6 text-fg-muted" />
        <span className="text-sm font-medium text-fg">
          {prompt} <span className="text-accent underline underline-offset-2">browse</span>
        </span>
        {hint !== undefined && <span className="text-xs text-fg-muted">{hint}</span>}
      </label>
    </div>
  );
}

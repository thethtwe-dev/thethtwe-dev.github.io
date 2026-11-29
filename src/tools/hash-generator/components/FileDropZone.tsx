import { FileText, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { DropZone } from '@/components/ui/DropZone';
import { formatBytes } from '@/utils/format';

interface FileDropZoneProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
  /** Note shown under the drop prompt. */
  hint: string;
}

/** Single-file picker: the shared DropZone, or the chosen file with a clear button. */
export function FileDropZone({ file, onFileChange, hint }: FileDropZoneProps) {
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
    <DropZone
      onFiles={([first]) => {
        if (first) onFileChange(first);
      }}
      prompt="Drop a file here or"
      hint={hint}
    />
  );
}

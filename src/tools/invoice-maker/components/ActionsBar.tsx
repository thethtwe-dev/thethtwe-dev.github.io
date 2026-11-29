import { Download, FileText, Printer, RotateCcw, Upload } from 'lucide-react';
import { useId, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/utils/cn';

interface ActionsBarProps {
  onPrint: () => void;
  onSample: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
}

/** Toolbar. Reset asks for a second click instead of a modal dialog. */
export function ActionsBar({ onPrint, onSample, onExport, onImport, onReset }: ActionsBarProps) {
  const importId = useId();
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="primary" onClick={onPrint}>
        <Printer aria-hidden="true" />
        Print / Save as PDF
      </Button>
      <Button variant="outline" onClick={onSample}>
        <FileText aria-hidden="true" />
        Load sample
      </Button>
      <Button variant="outline" onClick={onExport}>
        <Download aria-hidden="true" />
        Export draft
      </Button>
      <label
        htmlFor={importId}
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent',
        )}
      >
        <Upload aria-hidden="true" />
        Import draft
        <input
          id={importId}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) onImport(file);
            event.currentTarget.value = '';
          }}
        />
      </label>
      <Button
        variant={confirmingReset ? 'secondary' : 'ghost'}
        className={cn(confirmingReset && 'text-danger')}
        onClick={() => {
          if (!confirmingReset) {
            setConfirmingReset(true);
            return;
          }
          setConfirmingReset(false);
          onReset();
        }}
        onBlur={() => {
          setConfirmingReset(false);
        }}
      >
        <RotateCcw aria-hidden="true" />
        {confirmingReset ? 'Click again to reset' : 'Reset'}
      </Button>
    </div>
  );
}

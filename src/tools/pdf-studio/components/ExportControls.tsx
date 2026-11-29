import { Download, LoaderCircle } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { downloadBlob } from '@/utils/download';
import { ensureExtension } from '@/utils/files';
import { formatBytes } from '@/utils/format';

import type { PdfOutput } from '../engine';

type RunState =
  | { status: 'idle' }
  | { status: 'busy' }
  | { status: 'done'; message: string; key: string }
  | { status: 'error'; message: string; key: string };

interface ExportControlsProps {
  fileName: string;
  onFileNameChange: (fileName: string) => void;
  /** Used when the field is blank or unusable. */
  fallbackFileName: string;
  actionLabel: string;
  busyLabel: string;
  /** What will be produced, e.g. "3 files · 24 pages". */
  summary?: ReactNode;
  /** Why the action is unavailable (shown instead of running), or null when ready. */
  blockedReason: string | null;
  /** Identifies the current inputs; results of earlier inputs are hidden once it changes. */
  inputsKey: string;
  run: () => Promise<PdfOutput>;
}

/** Wait until the browser has painted, so the busy state shows before heavy synchronous work. */
function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      setTimeout(resolve, 0);
    });
  });
}

function pluralPages(count: number): string {
  return `${String(count)} page${count === 1 ? '' : 's'}`;
}

export function ExportControls({
  fileName,
  onFileNameChange,
  fallbackFileName,
  actionLabel,
  busyLabel,
  summary,
  blockedReason,
  inputsKey,
  run,
}: ExportControlsProps) {
  const [state, setState] = useState<RunState>({ status: 'idle' });
  const hintId = useId();
  const busy = state.status === 'busy';
  const visible = state.status === 'done' || state.status === 'error' ? state : null;
  const current = visible?.key === inputsKey ? visible : null;

  async function handleClick() {
    if (blockedReason !== null || busy) return;
    const key = inputsKey;
    setState({ status: 'busy' });
    await nextPaint();
    try {
      const output = await run();
      const name = ensureExtension(fileName, 'pdf', fallbackFileName);
      downloadBlob(new Blob([output.bytes], { type: 'application/pdf' }), name);
      setState({
        status: 'done',
        key,
        message: `Downloaded ${name} · ${pluralPages(output.pageCount)} · ${formatBytes(output.bytes.byteLength)}`,
      });
    } catch (error) {
      setState({
        status: 'error',
        key,
        message: error instanceof Error ? error.message : 'Something went wrong.',
      });
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <TextField
          label="Output file name"
          className="min-w-0 flex-1"
          value={fileName}
          placeholder={fallbackFileName}
          onChange={(event) => {
            onFileNameChange(event.currentTarget.value);
          }}
        />
        <Button
          variant="primary"
          aria-disabled={blockedReason !== null || busy}
          aria-describedby={hintId}
          onClick={() => {
            void handleClick();
          }}
        >
          {busy ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          ) : (
            <Download aria-hidden="true" />
          )}
          {busy ? busyLabel : actionLabel}
        </Button>
      </div>
      <p id={hintId} role="status" className="text-xs text-fg-muted tabular-nums">
        {busy
          ? `${busyLabel} This happens on your device.`
          : current?.status === 'done'
            ? current.message
            : (blockedReason ?? summary)}
      </p>
      {current?.status === 'error' && (
        <Alert variant="danger" role="alert">
          {current.message}
        </Alert>
      )}
    </div>
  );
}

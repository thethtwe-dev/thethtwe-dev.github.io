import { FileText, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { DropZone } from '@/components/ui/DropZone';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextField } from '@/components/ui/TextField';
import { baseName } from '@/utils/files';
import { formatBytes } from '@/utils/format';

import type { Rotation } from '../engine';
import { PDF_ACCEPT, type Rejected, validateFiles } from '../logic/files';
import { describePages, pagesToKeep, parsePageRanges, type SplitMode } from '../logic/ranges';
import { loadEngine } from '../loadEngine';
import { ExportControls } from './ExportControls';
import { ROTATION_OPTIONS, SPLIT_MODE_OPTIONS } from './options';
import { LargeInputWarning, RejectedFiles } from './RejectedFiles';

interface LoadedPdf {
  id: string;
  file: File;
  pageCount: number | null;
  error: string | null;
}

function pages(count: number) {
  return `${String(count)} page${count === 1 ? '' : 's'}`;
}

export function SplitPanel() {
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [rejected, setRejected] = useState<readonly Rejected[]>([]);
  const [rangeText, setRangeText] = useState('');
  const [mode, setMode] = useState<SplitMode>('extract');
  const [rotation, setRotation] = useState<Rotation>(0);
  /** `null` until the user edits it: then the name follows the loaded file and mode. */
  const [fileName, setFileName] = useState<string | null>(null);

  function loadFile(files: File[]) {
    const { accepted, rejected: skipped } = validateFiles(files.slice(0, 1), 'pdf', 0);
    setRejected(skipped);
    const [file] = accepted;
    if (!file) return;
    const id = crypto.randomUUID();
    setPdf({ id, file, pageCount: null, error: null });
    setFileName(null);
    void (async () => {
      let update: Pick<LoadedPdf, 'pageCount' | 'error'>;
      try {
        const engine = await loadEngine();
        const bytes = new Uint8Array(await file.arrayBuffer());
        update = { pageCount: await engine.countPages({ name: file.name, bytes }), error: null };
      } catch (error) {
        update = {
          pageCount: null,
          error: error instanceof Error ? error.message : 'This file could not be read.',
        };
      }
      setPdf((current) => (current?.id === id ? { ...current, ...update } : current));
    })();
  }

  const pageCount = pdf?.pageCount ?? null;
  const blank = rangeText.trim() === '';
  const parsed = pageCount === null || blank ? null : parsePageRanges(rangeText, pageCount);
  const selected = parsed?.ok ? parsed.pages : null;
  const keep = pageCount === null ? [] : pagesToKeep(blank ? null : selected, pageCount, mode);

  let blockedReason: string | null = null;
  if (!pdf) blockedReason = 'Add a PDF to split or rotate.';
  else if (pdf.error !== null) blockedReason = 'Choose a PDF that can be read.';
  else if (pageCount === null) blockedReason = 'Reading file…';
  else if (parsed && !parsed.ok) blockedReason = 'Fix the page selection.';
  else if (blank && mode === 'remove') blockedReason = 'Enter the pages to remove.';
  else if (keep.length === 0) blockedReason = 'Removing every page would leave an empty PDF.';

  const rangeHint =
    pageCount === null
      ? 'For example 1-3, 5, 8-10. “7-” means page 7 to the end.'
      : blank
        ? mode === 'extract'
          ? `Leave blank to use all ${pages(pageCount)} (for example, to rotate the whole PDF).`
          : 'For example 1-3, 5, 8-10.'
        : selected
          ? `Selected ${pages(selected.length)}: ${describePages(selected)}`
          : undefined;

  const defaultName = pdf
    ? `${baseName(pdf.file.name)}-${mode === 'extract' ? (blank ? 'rotated' : 'extracted') : 'edited'}.pdf`
    : 'document.pdf';

  return (
    <div className="flex flex-col gap-5">
      {pdf ? (
        <div className="flex items-center gap-3 rounded-lg border border-border p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface-muted">
            <FileText aria-hidden="true" className="size-5 text-fg-muted" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-fg" title={pdf.file.name}>
              {pdf.file.name}
            </p>
            <p className="font-mono text-xs text-fg-muted tabular-nums">
              {pdf.pageCount === null
                ? pdf.error
                  ? 'Unreadable'
                  : 'Reading…'
                : pages(pdf.pageCount)}{' '}
              · {formatBytes(pdf.file.size)}
            </p>
            {pdf.error && <p className="mt-0.5 text-xs text-danger">{pdf.error}</p>}
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Remove ${pdf.file.name}`}
            onClick={() => {
              setPdf(null);
              setFileName(null);
            }}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <DropZone
          accept={PDF_ACCEPT}
          prompt="Drop a PDF here or"
          hint="Extract or remove pages, and rotate them."
          onFiles={loadFile}
        />
      )}
      <RejectedFiles rejected={rejected} />
      {pdf && <LargeInputWarning bytes={pdf.file.size} />}

      <TextField
        label="Pages"
        placeholder="e.g. 1-3, 5, 8-10"
        value={rangeText}
        error={parsed && !parsed.ok ? parsed.error : null}
        hint={rangeHint}
        onChange={(event) => {
          setRangeText(event.currentTarget.value);
        }}
      />
      <OptionGroup<SplitMode>
        legend="Mode"
        layout="cards"
        options={SPLIT_MODE_OPTIONS}
        value={mode}
        onValueChange={setMode}
      />
      <div>
        <OptionGroup<Rotation>
          legend="Rotate pages"
          options={ROTATION_OPTIONS}
          value={rotation}
          onValueChange={setRotation}
        />
        <p className="mt-2 text-xs text-fg-muted">
          Clockwise, added to each page’s current rotation.
        </p>
      </div>

      <ExportControls
        fileName={fileName ?? defaultName}
        onFileNameChange={setFileName}
        fallbackFileName={defaultName}
        actionLabel="Build & Download"
        busyLabel="Building…"
        summary={`The new PDF will have ${pages(keep.length)}.`}
        blockedReason={blockedReason}
        inputsKey={`${pdf?.id ?? ''}|${rangeText}|${mode}|${String(rotation)}`}
        run={async () => {
          if (!pdf) throw new Error('Add a PDF first.');
          const engine = await loadEngine();
          const bytes = new Uint8Array(await pdf.file.arrayBuffer());
          return engine.rebuildPdf({ name: pdf.file.name, bytes }, keep, rotation);
        }}
      />
    </div>
  );
}

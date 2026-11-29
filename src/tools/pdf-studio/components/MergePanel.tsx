import { useState } from 'react';

import { DropZone } from '@/components/ui/DropZone';
import { moveItem } from '@/utils/array';
import { formatBytes } from '@/utils/format';

import { PDF_ACCEPT, type Rejected, totalBytes, validateFiles } from '../logic/files';
import { loadEngine } from '../loadEngine';
import { ExportControls } from './ExportControls';
import { FileList } from './FileList';
import { LargeInputWarning, RejectedFiles } from './RejectedFiles';

interface PdfItem {
  id: string;
  file: File;
  pageCount: number | null;
  error: string | null;
}

const FALLBACK_NAME = 'merged.pdf';

function pages(count: number) {
  return `${String(count)} page${count === 1 ? '' : 's'}`;
}

export function MergePanel() {
  const [items, setItems] = useState<readonly PdfItem[]>([]);
  const [rejected, setRejected] = useState<readonly Rejected[]>([]);
  const [fileName, setFileName] = useState(FALLBACK_NAME);

  function addFiles(files: File[]) {
    const { accepted, rejected: skipped } = validateFiles(files, 'pdf', items.length);
    setRejected(skipped);
    const added = accepted.map((file) => ({
      id: crypto.randomUUID(),
      file,
      pageCount: null,
      error: null,
    }));
    setItems((current) => [...current, ...added]);
    for (const item of added) {
      void (async () => {
        let update: Pick<PdfItem, 'pageCount' | 'error'>;
        try {
          const engine = await loadEngine();
          const bytes = new Uint8Array(await item.file.arrayBuffer());
          update = {
            pageCount: await engine.countPages({ name: item.file.name, bytes }),
            error: null,
          };
        } catch (error) {
          update = {
            pageCount: null,
            error: error instanceof Error ? error.message : 'This file could not be read.',
          };
        }
        setItems((current) =>
          current.map((candidate) =>
            candidate.id === item.id ? { ...candidate, ...update } : candidate,
          ),
        );
      })();
    }
  }

  const totalPages = items.reduce((total, item) => total + (item.pageCount ?? 0), 0);
  const size = totalBytes(items.map((item) => item.file));
  const reading = items.some((item) => item.pageCount === null && item.error === null);
  const blockedReason =
    items.length < 2
      ? 'Add at least two PDFs to merge.'
      : items.some((item) => item.error !== null)
        ? 'Remove the files that can’t be read to continue.'
        : reading
          ? 'Reading files…'
          : null;

  return (
    <div className="flex flex-col gap-5">
      <DropZone
        multiple
        accept={PDF_ACCEPT}
        prompt="Drop PDF files here or"
        hint="Files are combined in the order shown. Use the arrows to reorder."
        onFiles={addFiles}
      />
      <RejectedFiles rejected={rejected} />
      {items.length > 0 && (
        <FileList
          label="PDFs to merge"
          items={items.map((item) => ({
            id: item.id,
            name: item.file.name,
            detail: `${item.pageCount === null ? (item.error ? 'Unreadable' : 'Reading…') : pages(item.pageCount)} · ${formatBytes(item.file.size)}`,
            error: item.error,
          }))}
          onMove={(id, offset) => {
            setItems((current) =>
              moveItem(
                current,
                current.findIndex((item) => item.id === id),
                offset,
              ),
            );
          }}
          onRemove={(id) => {
            setItems((current) => current.filter((item) => item.id !== id));
          }}
        />
      )}
      <LargeInputWarning bytes={size} />
      <ExportControls
        fileName={fileName}
        onFileNameChange={setFileName}
        fallbackFileName={FALLBACK_NAME}
        actionLabel="Merge & Download"
        busyLabel="Merging…"
        summary={`${String(items.length)} files · ${pages(totalPages)} · ${formatBytes(size)} in total`}
        blockedReason={blockedReason}
        inputsKey={items.map((item) => item.id).join()}
        run={async () => {
          const engine = await loadEngine();
          const sources = await Promise.all(
            items.map(async (item) => ({
              name: item.file.name,
              bytes: new Uint8Array(await item.file.arrayBuffer()),
            })),
          );
          return engine.mergePdfs(sources);
        }}
      />
    </div>
  );
}

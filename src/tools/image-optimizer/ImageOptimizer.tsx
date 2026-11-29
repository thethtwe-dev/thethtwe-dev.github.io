import { Download, ImageIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { DropZone } from '@/components/ui/DropZone';
import { downloadBlob } from '@/utils/download';
import { formatBytes } from '@/utils/format';

import { PreviewPanel } from './components/PreviewPanel';
import { ResultList, SavingsBadge } from './components/ResultList';
import { SettingsPanel } from './components/SettingsPanel';
import { useImageBatch } from './hooks/useImageBatch';
import { ACCEPT_ATTRIBUTE, MAX_FILE_BYTES, MAX_FILES, type Rejected } from './logic/validate';
import { createZip, uniqueFileNames } from './logic/zip';

export default function ImageOptimizer() {
  const { batch, items, settings } = useImageBatch();
  const [rejected, setRejected] = useState<readonly Rejected[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);

  const selected = items.find((item) => item.id === selectedId) ?? items[0];
  const done = items.filter((item) => item.status === 'done' && item.result !== null);
  const processingCount = items.filter((item) => item.status === 'processing').length;
  const originalTotal = done.reduce((total, item) => total + item.file.size, 0);
  const outputTotal = done.reduce((total, item) => total + (item.result?.blob.size ?? 0), 0);

  async function downloadAll() {
    setZipError(null);
    const results = done.flatMap((item) => (item.result ? [item.result] : []));
    const [only] = results;
    if (results.length === 1 && only) {
      downloadBlob(only.blob, only.fileName);
      return;
    }
    try {
      const names = uniqueFileNames(results.map((result) => result.fileName));
      const entries = await Promise.all(
        results.map(async (result, index) => ({
          name: names[index] ?? result.fileName,
          data: new Uint8Array(await result.blob.arrayBuffer()),
        })),
      );
      const zip = new Blob(createZip(entries, new Date()), { type: 'application/zip' });
      downloadBlob(zip, 'optimized-images.zip');
    } catch (error) {
      setZipError(error instanceof Error ? error.message : 'Could not create the ZIP file.');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <DropZone
        multiple
        accept={ACCEPT_ATTRIBUTE}
        prompt="Drop images here or"
        hint={`JPEG, PNG, WebP, GIF, AVIF or BMP · up to ${String(MAX_FILES)} images, ${formatBytes(MAX_FILE_BYTES)} each`}
        onFiles={(files) => {
          setRejected(batch.add(files));
        }}
      />

      {rejected.length > 0 && (
        <Alert
          variant="warning"
          role="alert"
          title={`${String(rejected.length)} ${rejected.length === 1 ? 'file was' : 'files were'} skipped`}
        >
          <ul className="flex flex-col gap-0.5">
            {rejected.map((file, index) => (
              <li key={`${file.name}-${String(index)}`}>
                <span className="font-medium break-all text-fg">{file.name}</span> — {file.reason}
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <SettingsPanel
              settings={settings}
              onSettingsChange={(next) => {
                batch.setSettings(next);
              }}
            />
          </CardContent>
        </Card>

        <div className="flex min-w-0 flex-col gap-6">
          {items.length === 0 || !selected ? (
            <Card className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
              <ImageIcon aria-hidden="true" className="size-8 text-fg-subtle" />
              <p className="text-sm font-medium text-fg">No images yet</p>
              <p className="max-w-sm text-sm text-fg-muted">
                Add photos or graphics to compress, resize or convert them. They are processed on
                this device and never uploaded.
              </p>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <PreviewPanel key={selected.id} item={selected} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <CardTitle>Results</CardTitle>
                    <p role="status" className="text-xs text-fg-muted tabular-nums">
                      {processingCount > 0
                        ? `Optimizing ${String(items.length - processingCount + 1)} of ${String(items.length)}…`
                        : done.length > 0
                          ? `${String(done.length)} of ${String(items.length)} optimized · ${formatBytes(originalTotal)} → ${formatBytes(outputTotal)}`
                          : 'Nothing could be optimized.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {processingCount === 0 && done.length > 0 && (
                      <SavingsBadge original={originalTotal} output={outputTotal} />
                    )}
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={done.length === 0 || processingCount > 0}
                      onClick={() => {
                        void downloadAll();
                      }}
                    >
                      <Download aria-hidden="true" />
                      {done.length > 1 ? 'Download all (.zip)' : 'Download'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        batch.clear();
                        setRejected([]);
                        setZipError(null);
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                      Clear all
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {zipError !== null && (
                    <Alert variant="danger" role="alert">
                      {zipError}
                    </Alert>
                  )}
                  <ResultList
                    items={items}
                    selectedId={selected.id}
                    onSelect={setSelectedId}
                    onRemove={(id) => {
                      batch.remove(id);
                    }}
                  />
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

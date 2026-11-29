import { useState } from 'react';

import { DropZone } from '@/components/ui/DropZone';
import { moveItem } from '@/utils/array';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { formatBytes } from '@/utils/format';

import { prepareImage } from '../images';
import { useRevokeObjectUrls } from '@/hooks/useRevokeObjectUrls';
import { IMAGE_ACCEPT, type Rejected, totalBytes, validateFiles } from '../logic/files';
import {
  DEFAULT_PAGE_OPTIONS,
  type MarginOption,
  type OrientationOption,
  type PageOptions,
  type PageSizeOption,
} from '../logic/layout';
import { loadEngine } from '../loadEngine';
import { ExportControls } from './ExportControls';
import { FileList } from './FileList';
import { MARGIN_OPTIONS, ORIENTATION_OPTIONS, PAGE_SIZE_OPTIONS } from './options';
import { LargeInputWarning, RejectedFiles } from './RejectedFiles';

interface ImageItem {
  id: string;
  file: File;
  url: string;
}

const FALLBACK_NAME = 'images.pdf';

export function ImagesPanel() {
  const [items, setItems] = useState<readonly ImageItem[]>([]);
  const [rejected, setRejected] = useState<readonly Rejected[]>([]);
  const [options, setOptions] = useState<PageOptions>(DEFAULT_PAGE_OPTIONS);
  const [fileName, setFileName] = useState(FALLBACK_NAME);
  useRevokeObjectUrls(items.map((item) => item.url));

  const size = totalBytes(items.map((item) => item.file));
  const update = (patch: Partial<PageOptions>) => {
    setOptions((current) => ({ ...current, ...patch }));
  };

  return (
    <div className="flex flex-col gap-5">
      <DropZone
        multiple
        accept={IMAGE_ACCEPT}
        prompt="Drop images here or"
        hint="JPEG, PNG, WebP, GIF, AVIF or BMP. One image per page, in the order shown."
        onFiles={(files) => {
          const { accepted, rejected: skipped } = validateFiles(files, 'image', items.length);
          setRejected(skipped);
          const added = accepted.map((file) => ({
            id: crypto.randomUUID(),
            file,
            url: URL.createObjectURL(file),
          }));
          setItems((current) => [...current, ...added]);
        }}
      />
      <RejectedFiles rejected={rejected} />
      {items.length > 0 && (
        <FileList
          label="Images to convert"
          items={items.map((item) => ({
            id: item.id,
            name: item.file.name,
            detail: formatBytes(item.file.size),
            thumbnail: item.url,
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

      <div className="grid gap-5 sm:grid-cols-3">
        <OptionGroup<PageSizeOption>
          legend="Page size"
          options={PAGE_SIZE_OPTIONS}
          value={options.pageSize}
          onValueChange={(pageSize) => {
            update({ pageSize });
          }}
        />
        {options.pageSize !== 'fit' && (
          <OptionGroup<OrientationOption>
            legend="Orientation"
            options={ORIENTATION_OPTIONS}
            value={options.orientation}
            onValueChange={(orientation) => {
              update({ orientation });
            }}
          />
        )}
        <OptionGroup<MarginOption>
          legend="Margin"
          options={MARGIN_OPTIONS}
          value={options.margin}
          onValueChange={(margin) => {
            update({ margin });
          }}
        />
      </div>
      <p className="-mt-2 text-xs text-fg-muted">
        {options.pageSize === 'fit'
          ? 'Each page matches its image’s size.'
          : 'Images are scaled to fit the page and centred. Auto turns wide images sideways.'}{' '}
        Photo location data (EXIF) is not included in the PDF.
      </p>

      <ExportControls
        fileName={fileName}
        onFileNameChange={setFileName}
        fallbackFileName={FALLBACK_NAME}
        actionLabel="Create & Download PDF"
        busyLabel="Creating PDF…"
        summary={`${String(items.length)} image${items.length === 1 ? '' : 's'} → ${String(items.length)} page${items.length === 1 ? '' : 's'} · ${formatBytes(size)}`}
        blockedReason={items.length === 0 ? 'Add at least one image.' : null}
        inputsKey={`${items.map((item) => item.id).join()}|${JSON.stringify(options)}`}
        run={async () => {
          const engine = await loadEngine();
          const prepared = [];
          // One at a time: decoding many large photos at once can exhaust memory.
          for (const item of items) prepared.push(await prepareImage(item.file));
          return engine.imagesToPdf(prepared, options);
        }}
      />
    </div>
  );
}

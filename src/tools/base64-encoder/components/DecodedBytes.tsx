import { Download } from 'lucide-react';
import { useMemo, useRef } from 'react';

import { Button } from '@/components/ui/Button';
import { downloadBlob } from '@/utils/download';
import { formatBytes } from '@/utils/format';

import { decodedFileName, previewImageType, sniffType } from '../logic/base64';
import { useObjectUrlSrc } from '../hooks/useObjectUrlSrc';

interface DecodedBytesProps {
  bytes: Uint8Array<ArrayBuffer>;
  /** MIME type declared by a data URI, if any. */
  mime: string | null;
  /** True when the bytes are also shown as text. */
  isText: boolean;
}

/**
 * Decoded bytes as a file: type, size, download (always as application/octet-stream, so the
 * browser saves rather than opens it) and a preview for real raster images only.
 */
export function DecodedBytes({ bytes, mime, isText }: DecodedBytesProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const imageType = previewImageType(bytes);
  const preview = useMemo(
    () => (imageType ? new Blob([bytes], { type: imageType }) : null),
    [bytes, imageType],
  );
  useObjectUrlSrc(imageRef, preview);
  const name = decodedFileName(bytes, mime);
  const kind = sniffType(bytes)?.mime ?? mime ?? (isText ? 'text' : 'binary data');

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-fg-muted tabular-nums">
          Decoded: {formatBytes(bytes.length)} · {kind}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            downloadBlob(new Blob([bytes], { type: 'application/octet-stream' }), name);
          }}
        >
          <Download aria-hidden="true" />
          Download {name}
        </Button>
      </div>
      {preview && (
        <img
          ref={imageRef}
          alt="Decoded image preview"
          className="max-h-64 max-w-full self-start rounded-md border border-border bg-surface-muted object-contain"
        />
      )}
    </div>
  );
}

import { Check, ClipboardCopy, Download, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { copyImageToClipboard, isImageClipboardSupported } from '@/utils/clipboard';
import { downloadBlob, downloadText } from '@/utils/download';

import type { QrResult } from '../logic/qr';
import { modulesToPath, renderSvg } from '../logic/render';
import { renderQrPng } from '../png';

interface QrPreviewProps {
  result: QrResult | null;
  /** Payload shown to the user (Wi-Fi password masked unless revealed). */
  displayPayload: string | null;
  payloadBytes: number;
  ecc: string;
  margin: number;
  foreground: string;
  background: string;
  pngSize: number;
  emptyMessage: string;
}

type CopyState = 'idle' | 'copied' | 'error';

export function QrPreview(props: QrPreviewProps) {
  const { result, margin, foreground, background } = props;
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [canCopyImage] = useState(isImageClipboardSupported);
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(resetTimer.current);
    },
    [],
  );

  if (!result) {
    return (
      <Card className="flex min-h-80 items-center justify-center p-6 text-center text-sm text-fg-muted">
        {props.emptyMessage}
      </Card>
    );
  }
  if (!result.ok) {
    return (
      <Card className="p-5">
        <Alert variant="danger" role="alert" title="Can’t encode this content">
          {result.error}
        </Alert>
      </Card>
    );
  }

  const { qr } = result;
  const total = qr.size + margin * 2;
  const pngOptions = { margin, foreground, background, sizePx: props.pngSize };

  async function copyPng() {
    if (!result?.ok) return;
    const success = await copyImageToClipboard(renderQrPng(result.qr, pngOptions));
    setCopyState(success ? 'copied' : 'error');
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => {
      setCopyState('idle');
    }, 2000);
  }

  return (
    <Card className="flex flex-col items-center gap-5 p-5">
      <svg
        viewBox={`0 0 ${total} ${total}`}
        role="img"
        aria-label={`QR code, version ${qr.version}`}
        shapeRendering="crispEdges"
        className="block aspect-square w-full max-w-72 rounded-lg ring-1 ring-border"
      >
        <rect width={total} height={total} fill={background} />
        <path d={modulesToPath(qr, margin)} fill={foreground} />
      </svg>

      <p className="font-mono text-xs text-fg-muted">
        Version {qr.version} · {qr.size}×{qr.size} modules · ECC {props.ecc} · {props.payloadBytes}{' '}
        bytes
      </p>

      <div className="flex flex-wrap justify-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            downloadText(
              renderSvg(qr, { margin, foreground, background }),
              'qr-code.svg',
              'image/svg+xml',
            );
          }}
        >
          <Download aria-hidden="true" />
          SVG
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void renderQrPng(qr, pngOptions).then((blob) => {
              downloadBlob(blob, `qr-code-${props.pngSize}.png`);
            });
          }}
        >
          <Download aria-hidden="true" />
          PNG ({props.pngSize}px)
        </Button>
        {canCopyImage && (
          <Button variant="outline" size="sm" onClick={() => void copyPng()}>
            {copyState === 'copied' ? (
              <Check aria-hidden="true" className="text-accent" />
            ) : copyState === 'error' ? (
              <X aria-hidden="true" className="text-danger" />
            ) : (
              <ClipboardCopy aria-hidden="true" />
            )}
            {copyState === 'copied' ? 'Copied' : copyState === 'error' ? 'Copy failed' : 'Copy PNG'}
          </Button>
        )}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {copyState === 'copied'
          ? 'QR code image copied'
          : copyState === 'error'
            ? 'Copy failed'
            : ''}
      </span>

      {props.displayPayload !== null && (
        <div className="w-full">
          <p className="text-xs font-medium text-fg-muted">Encoded payload</p>
          <code
            aria-label="Encoded payload"
            className="mt-1 block max-h-28 overflow-auto rounded-md border border-border bg-surface-muted/50 px-3 py-2 font-mono text-xs break-all text-fg"
          >
            {props.displayPayload}
          </code>
        </div>
      )}
    </Card>
  );
}

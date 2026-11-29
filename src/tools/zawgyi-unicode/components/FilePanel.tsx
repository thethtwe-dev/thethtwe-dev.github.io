import { Download, FileText, LoaderCircle, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { DropZone } from '@/components/ui/DropZone';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { Toggle } from '@/components/ui/Toggle';
import { useAsync } from '@/hooks/useAsync';
import { downloadBlob } from '@/utils/download';
import { formatBytes } from '@/utils/format';

import {
  convertLine,
  convertText,
  type Direction,
  outputEncoding,
  planFor,
  splitKeepingEnds,
} from '../logic/convert';
import { detectEncoding, hasMyanmar } from '../logic/detect';
import {
  convertedFileName,
  decodeTextFile,
  encodeTextFile,
  FILE_ACCEPT,
  formatOf,
  type TextFormat,
  validateTextFile,
} from '../logic/files';
import { isTimingLine, structuralLines } from '../logic/subtitles';
import { EncodingBadge } from './EncodingBadge';
import { DIRECTION_OPTIONS, langFor } from './options';
import { ZawgyiNote } from './ZawgyiNote';

interface LoadedFile {
  id: string;
  name: string;
  size: number;
  format: TextFormat;
  text: string;
}

const PREVIEW_LINES = 8;

export function FilePanel() {
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [direction, setDirection] = useState<Direction>('auto');
  const [withBom, setWithBom] = useState(false);
  const [progress, setProgress] = useState(0);

  async function load(files: File[]) {
    const [chosen] = files;
    if (!chosen) return;
    const problem = validateTextFile(chosen);
    if (problem) {
      setError(`${chosen.name}: ${problem}`);
      return;
    }
    try {
      const { text, hadBom } = decodeTextFile(new Uint8Array(await chosen.arrayBuffer()));
      setFile({
        id: crypto.randomUUID(),
        name: chosen.name,
        size: chosen.size,
        format: formatOf(chosen.name) ?? 'txt',
        text,
      });
      setWithBom(hadBom);
      setError(null);
    } catch (cause) {
      setError(`${chosen.name}: ${cause instanceof Error ? cause.message : 'could not be read.'}`);
    }
  }

  const structure = useMemo(() => {
    if (!file) return null;
    const { lines } = splitKeepingEnds(file.text);
    const keep = structuralLines(lines, file.format);
    const previewLines: string[] = [];
    for (let index = 0; index < lines.length && previewLines.length < PREVIEW_LINES; index += 1) {
      const line = lines[index] ?? '';
      if (!keep[index] && hasMyanmar(line)) previewLines.push(line);
    }
    return { lines, keep, previewLines, cues: lines.filter(isTimingLine).length };
  }, [file]);
  const detection = useMemo(() => detectEncoding(file?.text ?? ''), [file]);
  const plan = planFor(direction, detection);
  const target = outputEncoding(plan);

  const result = useAsync(file && plan !== 'none' ? `${file.id}:${plan}` : null, (signal) => {
    if (!file || !structure) return Promise.reject(new Error('No file'));
    return convertText(file.text, plan, {
      signal,
      keep: (index) => structure.keep[index] ?? false,
      onProgress: (done, total) => {
        setProgress(total === 0 ? 1 : done / total);
      },
    });
  });

  const preview = (structure?.previewLines ?? []).map((line) => ({
    before: line,
    after: convertLine(line, plan),
  }));

  const subtitle = file?.format === 'srt' || file?.format === 'vtt';

  return (
    <div className="flex flex-col gap-5">
      {file ? (
        <div className="flex items-center gap-3 rounded-lg border border-border p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface-muted">
            <FileText aria-hidden="true" className="size-5 text-fg-muted" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-fg" title={file.name}>
              {file.name}
            </p>
            <p className="font-mono text-xs text-fg-muted tabular-nums">
              {file.format.toUpperCase()} · {formatBytes(file.size)} ·{' '}
              {(structure?.lines.length ?? 0).toLocaleString('en-US')} lines
              {subtitle ? ` · ${(structure?.cues ?? 0).toLocaleString('en-US')} cues` : ''}
            </p>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Remove ${file.name}`}
            onClick={() => {
              setFile(null);
            }}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <DropZone
          accept={FILE_ACCEPT}
          prompt="Drop a subtitle or text file here or"
          hint=".srt, .vtt, .txt, .md or .csv · up to 20 MiB · UTF-8 or UTF-16"
          onFiles={(files) => {
            void load(files);
          }}
        />
      )}
      {error !== null && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {file && (
        <>
          <EncodingBadge detection={detection} />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <OptionGroup<Direction>
              legend="Direction"
              options={DIRECTION_OPTIONS}
              value={direction}
              onValueChange={setDirection}
            />
            <Toggle
              label="Add UTF-8 BOM"
              description="Helps some older Windows players and Excel."
              checked={withBom}
              onCheckedChange={setWithBom}
            />
          </div>
          {subtitle && (
            <p className="text-xs text-fg-muted">
              Cue numbers, timestamps{file.format === 'vtt' ? ', cue settings and NOTE blocks' : ''}{' '}
              are kept exactly; only dialogue lines are converted.
            </p>
          )}

          {preview.length > 0 && (
            <section aria-label="Preview" className="flex flex-col gap-2">
              <h3 className="text-xs text-fg-muted">
                Preview: first {preview.length} lines with Myanmar text
              </h3>
              <div
                aria-hidden="true"
                className="hidden grid-cols-2 gap-3 border-b border-border pb-2 text-xs font-medium text-fg-muted sm:grid"
              >
                <span>Before</span>
                <span>After{target ? ` (${target === 'zawgyi' ? 'Zawgyi' : 'Unicode'})` : ''}</span>
              </div>
              <ol className="flex flex-col divide-y divide-border">
                {preview.map((row, index) => (
                  <li key={index} className="grid gap-1 py-2 text-sm sm:grid-cols-2 sm:gap-3">
                    <p lang={langFor(detection.encoding)} className="break-words text-fg-muted">
                      <span className="mr-1.5 text-xs text-fg-subtle sm:sr-only">Before:</span>
                      {row.before}
                    </p>
                    <p lang={langFor(target)} className="break-words text-fg">
                      <span className="mr-1.5 text-xs text-fg-subtle sm:sr-only">After:</span>
                      {row.after}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <Button
              variant="primary"
              disabled={result.status !== 'success' || target === null}
              onClick={() => {
                if (result.status !== 'success' || target === null) return;
                const bytes = encodeTextFile(result.value.text, withBom);
                downloadBlob(
                  new Blob([bytes], { type: 'text/plain;charset=utf-8' }),
                  convertedFileName(file.name, target),
                );
              }}
            >
              <Download aria-hidden="true" />
              Download converted file
            </Button>
            <p role="status" className="text-xs text-fg-muted tabular-nums">
              {plan === 'none' ? (
                'No Myanmar text found — nothing to convert.'
              ) : result.status === 'pending' ? (
                <span className="inline-flex items-center gap-1.5">
                  <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
                  Converting… {Math.round(progress * 100)}%
                </span>
              ) : result.status === 'success' ? (
                `${convertedFileName(file.name, target ?? 'unicode')} · ${result.value.changedLines.toLocaleString('en-US')} of ${result.value.totalLines.toLocaleString('en-US')} lines changed`
              ) : result.status === 'error' ? (
                'Conversion failed.'
              ) : (
                ''
              )}
            </p>
          </div>
          {target === 'zawgyi' && <ZawgyiNote />}
        </>
      )}
    </div>
  );
}

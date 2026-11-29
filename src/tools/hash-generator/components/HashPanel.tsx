import { useRef, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { TextArea } from '@/components/ui/TextArea';
import { useAsync } from '@/hooks/useAsync';
import { cn } from '@/utils/cn';
import { utf8Encode } from '@/utils/encoding';
import { formatBytes } from '@/utils/format';

import { findMatches, parseExpectedDigest } from '../logic/compare';
import {
  DIGEST_BITS,
  digestAll,
  HASH_ALGORITHMS,
  LEGACY_ALGORITHMS,
  MAX_FILE_BYTES,
} from '../logic/digest';
import { encodeDigest, type OutputEncoding } from '../logic/output';
import { FileDropZone } from './FileDropZone';
import { ENCODING_OPTIONS } from './options';
import { VerifyField } from './VerifyField';

type InputMode = 'text' | 'file';

const MODE_OPTIONS: readonly Option<InputMode>[] = [
  { value: 'text', label: 'Text' },
  { value: 'file', label: 'File' },
];

export function HashPanel() {
  const [mode, setMode] = useState<InputMode>('text');
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<{ id: number; file: File } | null>(null);
  const nextFileId = useRef(0);
  const [encoding, setEncoding] = useState<OutputEncoding>('hex');
  const [expected, setExpected] = useState('');

  const tooLarge = selected !== null && selected.file.size > MAX_FILE_BYTES;
  const key =
    mode === 'text' ? `text:${text}` : selected && !tooLarge ? `file:${selected.id}` : null;
  const digests = useAsync(key, async () => {
    if (mode === 'file') {
      if (!selected) throw new Error('No file selected.');
      return digestAll(await selected.file.arrayBuffer());
    }
    return digestAll(utf8Encode(text));
  });

  const shown =
    digests.status === 'success'
      ? digests.value
      : digests.status === 'pending'
        ? digests.stale
        : undefined;
  const isStale = digests.status === 'pending';
  const matches =
    digests.status === 'success' ? findMatches(expected, digests.value, HASH_ALGORITHMS) : null;

  function selectFile(file: File | null) {
    nextFileId.current += 1;
    setSelected(file ? { id: nextFileId.current, file } : null);
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-5 p-5">
        <OptionGroup legend="Input" options={MODE_OPTIONS} value={mode} onValueChange={setMode} />
        {mode === 'text' ? (
          <TextArea
            label="Text to hash"
            rows={5}
            placeholder="Type or paste text — hashed live as UTF-8"
            value={text}
            hint={`${utf8Encode(text).length.toLocaleString('en-US')} bytes (UTF-8)`}
            onChange={(event) => {
              setText(event.currentTarget.value);
            }}
          />
        ) : (
          <>
            <FileDropZone
              file={selected?.file ?? null}
              onFileChange={selectFile}
              hint={`Read locally with File.arrayBuffer() — never uploaded. Up to ${formatBytes(MAX_FILE_BYTES)}.`}
            />
            {tooLarge && (
              <Alert variant="danger" role="alert" title="File too large">
                Hashing reads the whole file into memory; files over {formatBytes(MAX_FILE_BYTES)}{' '}
                aren’t supported in the browser.
              </Alert>
            )}
          </>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-sm font-medium text-fg">Digests</h3>
            <p className="mt-0.5 text-xs text-fg-muted" role="status" aria-live="polite">
              {digests.status === 'pending' ? 'Hashing…' : 'Computed with crypto.subtle.digest'}
            </p>
          </div>
          <OptionGroup
            legend={<span className="sr-only">Output encoding</span>}
            options={ENCODING_OPTIONS}
            value={encoding}
            onValueChange={setEncoding}
          />
        </div>

        {digests.status === 'error' ? (
          <div className="p-5">
            <Alert variant="danger" title="Couldn’t hash this input">
              {digests.error instanceof Error ? digests.error.message : 'Unknown error.'}
            </Alert>
          </div>
        ) : shown ? (
          <ul
            aria-label="Digests"
            className={cn('divide-y divide-border transition-opacity', isStale && 'opacity-60')}
          >
            {HASH_ALGORITHMS.map((algorithm) => {
              const value = encodeDigest(shown[algorithm], encoding);
              const matched = matches?.includes(algorithm) ?? false;
              return (
                <li
                  key={algorithm}
                  className={cn('flex items-start gap-3 px-5 py-3', matched && 'bg-accent/5')}
                >
                  <div className="w-24 shrink-0">
                    <p className="font-mono text-sm text-fg">{algorithm}</p>
                    <p className="text-xs text-fg-subtle">{DIGEST_BITS[algorithm]}-bit</p>
                    {LEGACY_ALGORITHMS.has(algorithm) && (
                      <Badge
                        variant="warning"
                        className="mt-1"
                        title="Collision attacks exist — use only for legacy checksums, not security."
                      >
                        Legacy
                      </Badge>
                    )}
                  </div>
                  <code className="min-w-0 flex-1 pt-0.5 font-mono text-sm break-all text-fg select-all">
                    {value}
                  </code>
                  {matched && <Badge variant="accent">Match</Badge>}
                  <CopyButton iconOnly value={value} label={`Copy ${algorithm}`} />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-fg-muted">
            {mode === 'file' ? 'Choose a file to compute its checksums.' : 'Hashing…'}
          </p>
        )}

        <div className="border-t border-border bg-surface-muted/40 p-5">
          <VerifyField
            label="Verify checksum"
            placeholder="Expected hash: hex, Base64, a sha256sum line or SRI (sha384-…)"
            value={expected}
            onChange={setExpected}
            parsable={parseExpectedDigest(expected).length > 0}
            matches={matches}
          />
        </div>
      </Card>
    </div>
  );
}

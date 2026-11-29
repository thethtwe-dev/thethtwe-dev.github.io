import { Download, FileText, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { DropZone } from '@/components/ui/DropZone';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { SelectField } from '@/components/ui/SelectField';
import { TextArea } from '@/components/ui/TextArea';
import { Toggle } from '@/components/ui/Toggle';
import { downloadText } from '@/utils/download';
import type { Bytes } from '@/utils/encoding';
import { baseName } from '@/utils/files';
import { formatBytes } from '@/utils/format';

import {
  buildDataUri,
  bytesAsText,
  decodeBase64Input,
  encodeBytes,
  encodeText,
  MAX_FILE_BYTES,
  type Variant,
  type Wrap,
} from '../logic/base64';
import { DecodedBytes } from './DecodedBytes';
import { formatStats } from './format';
import {
  type Direction,
  type Source,
  SOURCE_OPTIONS,
  VARIANT_OPTIONS,
  WRAP_OPTIONS,
} from './options';
import { DirectionBar, OutputArea } from './shared';

interface LoadedFile {
  name: string;
  type: string;
  size: number;
  bytes: Bytes;
}

const isWrap = (value: number): value is Wrap => value === 0 || value === 64 || value === 76;

export function Base64Panel() {
  const [direction, setDirection] = useState<Direction>('encode');
  const [variant, setVariant] = useState<Variant>('standard');
  const [wrap, setWrap] = useState<Wrap>(0);
  const [source, setSource] = useState<Source>('text');
  const [text, setText] = useState('');
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [asDataUri, setAsDataUri] = useState(true);

  const encoding = direction === 'encode';
  const fileText = useMemo(
    () => (file && !encoding ? (bytesAsText(file.bytes) ?? '') : ''),
    [file, encoding],
  );
  const decodeInput = source === 'file' ? fileText : text;

  // Encode
  const encoded = useMemo(() => {
    if (!encoding) return '';
    if (source === 'text') return text === '' ? '' : encodeText(text, variant, wrap);
    if (!file) return '';
    // Data URIs always use standard Base64 on one line.
    return asDataUri
      ? buildDataUri(file.type, encodeBytes(file.bytes, 'standard'))
      : encodeBytes(file.bytes, variant, wrap);
  }, [encoding, source, text, file, variant, wrap, asDataUri]);

  // Decode
  const decoded = useMemo(
    () => (encoding || decodeInput.trim() === '' ? null : decodeBase64Input(decodeInput, variant)),
    [encoding, decodeInput, variant],
  );
  const decodedText = decoded?.ok ? bytesAsText(decoded.bytes) : null;

  const output = encoding ? encoded : (decodedText ?? '');
  const canSwap = source === 'text' && output !== '';

  async function loadFile(files: File[]) {
    const [chosen] = files;
    if (!chosen) return;
    if (chosen.size > MAX_FILE_BYTES) {
      setFileError(`${chosen.name} is larger than ${formatBytes(MAX_FILE_BYTES)}.`);
      return;
    }
    setFile({
      name: chosen.name,
      type: chosen.type,
      size: chosen.size,
      bytes: new Uint8Array(await chosen.arrayBuffer()),
    });
    setFileError(null);
  }

  return (
    <div className="flex flex-col gap-5">
      <DirectionBar
        direction={direction}
        onDirectionChange={(next) => {
          setDirection(next);
          setFile(null);
        }}
        canSwap={canSwap}
        onSwap={() => {
          setText(output);
          setDirection(encoding ? 'decode' : 'encode');
        }}
      >
        <OptionGroup<Variant>
          legend="Alphabet"
          options={VARIANT_OPTIONS}
          value={variant}
          onValueChange={setVariant}
        />
        <OptionGroup<Source>
          legend="Input"
          options={SOURCE_OPTIONS}
          value={source}
          onValueChange={setSource}
        />
        {encoding && !(source === 'file' && asDataUri) && (
          <SelectField
            label="Line breaks"
            value={String(wrap)}
            options={WRAP_OPTIONS}
            onChange={(event) => {
              const next = Number(event.currentTarget.value);
              if (isWrap(next)) setWrap(next);
            }}
          />
        )}
      </DirectionBar>

      {source === 'text' ? (
        <TextArea
          label={encoding ? 'Text to encode' : 'Base64 or data: URI'}
          mono={!encoding}
          rows={6}
          placeholder={
            encoding
              ? 'Type or paste any text — UTF-8, Burmese and emoji work.'
              : 'SGVsbG8sIHdvcmxkIQ== or data:image/png;base64,…'
          }
          value={text}
          hint={text === '' ? undefined : formatStats(text)}
          onChange={(event) => {
            setText(event.currentTarget.value);
          }}
        />
      ) : file ? (
        <div className="flex items-center gap-3 rounded-lg border border-border p-3">
          <FileText aria-hidden="true" className="size-5 shrink-0 text-fg-muted" />
          <p className="min-w-0 flex-1 truncate text-sm text-fg" title={file.name}>
            {file.name}{' '}
            <span className="font-mono text-xs text-fg-muted">
              · {formatBytes(file.size)}
              {file.type ? ` · ${file.type}` : ''}
            </span>
          </p>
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
          prompt={encoding ? 'Drop any file here or' : 'Drop a text file containing Base64 here or'}
          hint={`Up to ${formatBytes(MAX_FILE_BYTES)}. The file stays on this device.`}
          onFiles={(files) => {
            void loadFile(files);
          }}
        />
      )}
      {fileError !== null && <p className="text-xs text-danger">{fileError}</p>}

      {encoding && source === 'file' && (
        <Toggle
          label="Output a data: URI"
          description="data:<type>;base64,… — ready for an <img src> or CSS url()."
          checked={asDataUri}
          onCheckedChange={setAsDataUri}
        />
      )}

      <OutputArea
        label={encoding ? (source === 'file' && asDataUri ? 'Data URI' : 'Base64') : 'Decoded text'}
        value={output}
        error={decoded && !decoded.ok ? decoded.error : null}
        placeholder={encoding ? 'The Base64 appears here.' : 'The decoded text appears here.'}
        hint={
          !encoding && decoded?.ok && decodedText === null
            ? 'The decoded bytes are not text — download them below.'
            : undefined
        }
        actions={
          encoding && output !== '' ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                downloadText(
                  output,
                  `${file && source === 'file' ? baseName(file.name) : 'base64'}.txt`,
                );
              }}
            >
              <Download aria-hidden="true" />
              .txt
            </Button>
          ) : undefined
        }
      />

      {!encoding && decoded?.ok && (
        <DecodedBytes bytes={decoded.bytes} mime={decoded.mime} isText={decodedText !== null} />
      )}
    </div>
  );
}

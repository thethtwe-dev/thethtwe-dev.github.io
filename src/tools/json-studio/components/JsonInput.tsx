import { Eraser, Sparkles } from 'lucide-react';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextArea } from '@/components/ui/TextArea';
import { formatBytes } from '@/utils/format';

import { errorExcerpt, type ParseResult } from '../logic/parse';
import { SAMPLE_JSON } from '../logic/sample';
import type { JsonStats } from '../logic/stats';

interface JsonInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Parse result for the (deferred) value; null when the input is empty. */
  result: ParseResult | null;
  stats: JsonStats | null;
  /** The text `result` was computed from (may lag `value` while typing). */
  parsedText: string;
}

function describeSize(stats: JsonStats): string | null {
  if (stats.size === null) return null;
  if (stats.type === 'object')
    return `${stats.size.toLocaleString('en-US')} ${stats.size === 1 ? 'key' : 'keys'}`;
  return `${stats.size.toLocaleString('en-US')} ${stats.size === 1 ? 'item' : 'items'}`;
}

export function JsonInput({ value, onChange, result, stats, parsedText }: JsonInputProps) {
  const error = result && !result.ok ? result.error : null;
  const excerpt = error ? errorExcerpt(parsedText, error) : null;

  return (
    <Card className="flex flex-col gap-4 p-5">
      <TextArea
        label="JSON input"
        rows={12}
        wrap="off"
        placeholder='Paste JSON here — e.g. {"name": "Ada"}'
        value={value}
        onChange={(event) => {
          onChange(event.currentTarget.value);
        }}
        aria-invalid={error ? true : undefined}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onChange(SAMPLE_JSON);
              }}
            >
              <Sparkles aria-hidden="true" />
              Load sample
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={value === ''}
              onClick={() => {
                onChange('');
              }}
            >
              <Eraser aria-hidden="true" />
              Clear
            </Button>
          </>
        }
      />

      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-fg-muted"
        role="status"
        aria-live="polite"
      >
        {result === null ? (
          <Badge variant="neutral">Empty</Badge>
        ) : result.ok ? (
          <Badge variant="accent">Valid JSON</Badge>
        ) : (
          <Badge variant="danger">Invalid JSON</Badge>
        )}
        {stats && (
          <dl className="flex flex-wrap gap-x-4 gap-y-1 font-mono">
            <div className="flex gap-1.5">
              <dt className="text-fg-subtle">size</dt>
              <dd className="text-fg">
                {formatBytes(stats.bytes)}
                {stats.bytes >= 1024 && ` (${stats.bytes.toLocaleString('en-US')} B)`}
              </dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-fg-subtle">type</dt>
              <dd className="text-fg">{stats.type}</dd>
            </div>
            {describeSize(stats) && (
              <div className="flex gap-1.5">
                <dt className="sr-only">size</dt>
                <dd className="text-fg">{describeSize(stats)}</dd>
              </div>
            )}
            <div className="flex gap-1.5">
              <dt className="text-fg-subtle">depth</dt>
              <dd className="text-fg">{stats.depth}</dd>
            </div>
          </dl>
        )}
      </div>

      {error && excerpt && (
        <Alert variant="danger" title={`Line ${error.line}, column ${error.column}`}>
          <p>{error.message}.</p>
          <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-surface px-3 py-2 font-mono text-xs leading-5 text-fg">
            {excerpt.line}
            {'\n'}
            <span className="text-danger">{`${' '.repeat(excerpt.caret)}^`}</span>
          </pre>
        </Alert>
      )}
    </Card>
  );
}

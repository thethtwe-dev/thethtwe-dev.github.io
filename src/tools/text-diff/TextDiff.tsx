import { ArrowLeftRight, Download, Eraser, Sparkles } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { TextArea } from '@/components/ui/TextArea';
import { Toggle } from '@/components/ui/Toggle';
import { downloadText } from '@/utils/download';

import { SplitView, UnifiedView } from './components/DiffViews';
import { diffLines, MAX_LINES } from './logic/diff';
import { SAMPLE_MODIFIED, SAMPLE_ORIGINAL } from './logic/sample';
import { toUnifiedDiff } from './logic/unified';
import { buildView } from './logic/view';

type ViewMode = 'split' | 'unified';

const VIEW_OPTIONS: readonly Option<ViewMode>[] = [
  { value: 'split', label: 'Split' },
  { value: 'unified', label: 'Unified' },
];

const CONTEXT_LINES = 3;

/**
 * Text Diff — line diff (Myers) with word-level highlights, split/unified views, whitespace and
 * case options, and a unified `.patch` export. Runs entirely in the page; nothing is stored.
 */
export default function TextDiff() {
  const [original, setOriginal] = useState('');
  const [modified, setModified] = useState('');
  const [view, setView] = useState<ViewMode>('split');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [showUnchanged, setShowUnchanged] = useState(false);

  // Diffing large inputs shouldn't block typing.
  const deferredOriginal = useDeferredValue(original);
  const deferredModified = useDeferredValue(modified);
  const options = useMemo(() => ({ ignoreWhitespace, ignoreCase }), [ignoreWhitespace, ignoreCase]);
  const result = useMemo(
    () => diffLines(deferredOriginal, deferredModified, options),
    [deferredOriginal, deferredModified, options],
  );
  const diff = result.ok ? result.diff : null;
  const items = useMemo(
    () =>
      diff ? buildView(diff, { ...options, context: showUnchanged ? null : CONTEXT_LINES }) : [],
    [diff, options, showUnchanged],
  );
  const patch = useMemo(
    () =>
      diff ? toUnifiedDiff(diff, { oldName: 'a/original.txt', newName: 'b/modified.txt' }) : '',
    [diff],
  );
  const isEmpty = original === '' && modified === '';
  const identical = diff !== null && !isEmpty && diff.stats.added === 0 && diff.stats.removed === 0;

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setOriginal(SAMPLE_ORIGINAL);
              setModified(SAMPLE_MODIFIED);
            }}
          >
            <Sparkles aria-hidden="true" />
            Load sample
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={isEmpty}
            onClick={() => {
              setOriginal(modified);
              setModified(original);
            }}
          >
            <ArrowLeftRight aria-hidden="true" />
            Swap A ↔ B
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={isEmpty}
            onClick={() => {
              setOriginal('');
              setModified('');
            }}
          >
            <Eraser aria-hidden="true" />
            Clear
          </Button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <TextArea
            label="Original (A)"
            rows={10}
            placeholder="Paste the original text"
            value={original}
            onChange={(event) => {
              setOriginal(event.currentTarget.value);
            }}
          />
          <TextArea
            label="Modified (B)"
            rows={10}
            placeholder="Paste the modified text"
            value={modified}
            onChange={(event) => {
              setModified(event.currentTarget.value);
            }}
          />
        </div>
      </Card>

      <Card className="flex flex-col gap-5 p-5 md:flex-row md:flex-wrap md:items-end md:gap-8">
        <OptionGroup legend="View" options={VIEW_OPTIONS} value={view} onValueChange={setView} />
        <Toggle
          label="Ignore whitespace"
          checked={ignoreWhitespace}
          onCheckedChange={setIgnoreWhitespace}
          className="md:w-48"
        />
        <Toggle
          label="Ignore case"
          checked={ignoreCase}
          onCheckedChange={setIgnoreCase}
          className="md:w-40"
        />
        <Toggle
          label="Show unchanged lines"
          checked={showUnchanged}
          onCheckedChange={setShowUnchanged}
          className="md:w-56"
        />
      </Card>

      {!result.ok ? (
        <Alert variant="warning" role="alert" title="Too large to diff here">
          Each side is limited to {MAX_LINES.toLocaleString('en-US')} lines to keep the page
          responsive (got {result.oldLines.toLocaleString('en-US')} and{' '}
          {result.newLines.toLocaleString('en-US')}).
        </Alert>
      ) : isEmpty ? (
        <p className="rounded-xl border border-dashed border-border-strong px-5 py-10 text-center text-sm text-fg-muted">
          Paste two versions of a text above, or load the sample.
        </p>
      ) : (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="flex flex-wrap items-center gap-2" role="status" aria-live="polite">
              <Badge variant="accent" className="font-mono">
                +{diff?.stats.added ?? 0} added
              </Badge>
              <Badge variant="danger" className="font-mono">
                −{diff?.stats.removed ?? 0} removed
              </Badge>
              <Badge variant="neutral" className="font-mono">
                {diff?.stats.unchanged ?? 0} unchanged
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <CopyButton value={patch} label="Copy patch" disabled={patch === ''} />
              <Button
                variant="outline"
                size="sm"
                disabled={patch === ''}
                onClick={() => {
                  downloadText(patch, 'changes.patch', 'text/x-diff;charset=utf-8');
                }}
              >
                <Download aria-hidden="true" />
                .patch
              </Button>
            </div>
          </div>
          {diff?.simplified && (
            <div className="border-b border-border p-4">
              <Alert variant="warning" title="Simplified diff">
                These texts differ too much for a line-by-line comparison, so everything is shown as
                replaced.
              </Alert>
            </div>
          )}
          {identical ? (
            <div className="p-4">
              <Alert variant="success" title="No differences">
                {ignoreWhitespace || ignoreCase
                  ? 'The texts match with the current ignore options.'
                  : 'Both texts are identical.'}
              </Alert>
            </div>
          ) : view === 'split' ? (
            <SplitView items={items} />
          ) : (
            <UnifiedView items={items} />
          )}
        </Card>
      )}
    </div>
  );
}

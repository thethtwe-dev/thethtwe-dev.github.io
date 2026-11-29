import { Download, Eraser, FileText, Undo2 } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { TextArea } from '@/components/ui/TextArea';
import { downloadText } from '@/utils/download';

import { ActionGroups, type CleanAction } from './components/ActionGroups';
import { StatsGrid } from './components/StatsGrid';
import { TopWords } from './components/TopWords';
import { CASE_LABELS, type CaseStyle, convertCase } from './logic/case';
import {
  collapseSpaces,
  removeDuplicateLines,
  removeEmptyLines,
  reverseLines,
  sortLines,
  stripHtmlTags,
  type TransformResult,
  trimLines,
} from './logic/clean';
import { applyAction, createHistory, setText, undo } from './logic/history';
import { SAMPLE_TEXT } from './logic/sample';
import { computeStats } from './logic/stats';

function clean(text: string, action: CleanAction, caseSensitive: boolean): TransformResult {
  switch (action.kind) {
    case 'trim':
      return trimLines(text);
    case 'collapse':
      return collapseSpaces(text);
    case 'empty':
      return removeEmptyLines(text);
    case 'dedupe':
      return removeDuplicateLines(text, caseSensitive);
    case 'sort':
      return sortLines(text, action.order);
    case 'reverse':
      return reverseLines(text);
    case 'html':
      return stripHtmlTags(text);
  }
}

/**
 * Word Counter & Text Cleaner. The text lives in React state only (never stored); stats are
 * computed from a deferred copy so typing stays responsive on long documents.
 */
export default function WordCounter() {
  const [history, setHistory] = useState(() => createHistory());
  const [status, setStatus] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const { text } = history;
  const deferredText = useDeferredValue(text);
  const stats = useMemo(() => computeStats(deferredText), [deferredText]);
  const empty = text === '';
  const canUndo = history.past.length > 0;

  function act(next: string, label: string, message: string) {
    setHistory(applyAction(history, next, label));
    setStatus(message);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <TextArea
          label="Text"
          mono={false}
          rows={12}
          placeholder="Type or paste text here…"
          value={text}
          onChange={(event) => {
            setHistory(setText(history, event.currentTarget.value));
          }}
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  act(SAMPLE_TEXT, 'Load sample', 'Loaded the sample text');
                }}
              >
                <FileText aria-hidden="true" />
                Load sample
              </Button>
              <CopyButton size="sm" variant="ghost" value={text} disabled={empty} />
              <Button
                size="sm"
                variant="ghost"
                disabled={empty}
                onClick={() => {
                  downloadText(text, 'text.txt');
                }}
              >
                <Download aria-hidden="true" />
                .txt
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-disabled={!canUndo}
                onClick={() => {
                  const result = undo(history);
                  if (result.label === null) return;
                  setHistory(result.state);
                  setStatus(`Undid “${result.label}”`);
                }}
              >
                <Undo2 aria-hidden="true" />
                Undo
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-disabled={empty}
                onClick={() => {
                  if (!empty) act('', 'Clear', 'Cleared the text');
                }}
              >
                <Eraser aria-hidden="true" />
                Clear
              </Button>
            </div>
          }
        />
        <p role="status" aria-label="Last action" className="min-h-4 text-xs text-fg-muted">
          {status}
        </p>
      </div>

      <StatsGrid stats={stats} />

      <ActionGroups
        disabled={empty}
        caseSensitive={caseSensitive}
        onCaseSensitiveChange={setCaseSensitive}
        onClean={(action, label) => {
          const result = clean(text, action, caseSensitive);
          act(result.text, label, result.message);
        }}
        onCase={(style: CaseStyle) => {
          const next = convertCase(text, style);
          const label = CASE_LABELS[style];
          act(next, label, next === text ? `Already ${label}` : `Converted to ${label}`);
        }}
      />

      <TopWords text={deferredText} totalWords={stats.words} />
    </div>
  );
}

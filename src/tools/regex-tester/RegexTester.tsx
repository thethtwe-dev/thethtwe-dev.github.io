import { Eraser, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { Tabs } from '@/components/ui/Tabs';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { useAsync } from '@/hooks/useAsync';
import { cn } from '@/utils/cn';

import { MatchList } from './components/MatchList';
import { MatchPreview } from './components/MatchPreview';
import { PatternField } from './components/PatternField';
import { PRESETS, SAMPLE } from './logic/presets';
import { compileRegex, type RunRequest } from './logic/regex';
import { REGEX_TIMEOUT_MS, runRegexInWorker, wait } from './runner';

type Tab = 'matches' | 'replace';

/** Coalesce keystrokes before spinning up a worker. */
const DEBOUNCE_MS = 120;

/**
 * Regex Tester — live matches, capture groups and replacement. Patterns run in a Web Worker
 * with a hard timeout, so catastrophic backtracking can't freeze the page.
 */
export default function RegexTester() {
  const [pattern, setPattern] = useState('');
  const [flags, setFlags] = useState('g');
  const [input, setInput] = useState('');
  const [replacement, setReplacement] = useState('');
  const [tab, setTab] = useState<Tab>('matches');

  const compiled = useMemo(() => compileRegex(pattern, flags), [pattern, flags]);
  const request: RunRequest | null =
    pattern !== '' && compiled.ok ? { pattern, flags, input, replacement } : null;
  const run = useAsync(request ? JSON.stringify(request) : null, async (signal) => {
    if (!request) throw new Error('Nothing to run.');
    await wait(DEBOUNCE_MS, signal);
    return runRegexInWorker(request, { signal });
  });

  const outcome =
    run.status === 'success' ? run.value : run.status === 'pending' ? run.stale : undefined;
  const isStale = run.status === 'pending';
  const result = outcome?.status === 'done' && outcome.response.ok ? outcome.response.result : null;

  function applyPreset(next: {
    pattern: string;
    flags: string;
    input: string;
    replacement?: string;
  }) {
    setPattern(next.pattern);
    setFlags(next.flags);
    setInput(next.input);
    setReplacement(next.replacement ?? '');
  }

  let status = 'Enter a pattern to start matching.';
  if (pattern !== '' && compiled.ok) {
    if (run.status === 'pending' && !outcome) status = 'Running…';
    else if (outcome?.status === 'timeout') status = `Stopped after ${REGEX_TIMEOUT_MS} ms`;
    else if (outcome?.status === 'error') status = 'Worker error';
    else if (result) {
      const count = result.matches.length;
      const ms =
        outcome?.status === 'done'
          ? ` · ${outcome.durationMs < 1 ? '<1' : Math.round(outcome.durationMs)} ms`
          : '';
      status = `${count === 0 ? 'No' : count.toLocaleString('en-US')}${result.truncated ? '+' : ''} ${count === 1 ? 'match' : 'matches'}${ms}`;
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-5 p-5">
        <PatternField
          pattern={pattern}
          flags={flags}
          onPatternChange={setPattern}
          onFlagsChange={setFlags}
          error={compiled.ok || pattern === '' ? null : compiled.error}
        />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-fg" id="regex-presets-label">
            Presets
          </p>
          <div
            role="group"
            aria-labelledby="regex-presets-label"
            className="flex flex-wrap gap-1.5"
          >
            {PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => {
                  applyPreset({ ...preset, input: preset.sample });
                }}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
        <TextArea
          label="Test string"
          rows={6}
          placeholder="Text to run the pattern against"
          value={input}
          onChange={(event) => {
            setInput(event.currentTarget.value);
          }}
          actions={
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  applyPreset(SAMPLE);
                }}
              >
                <Sparkles aria-hidden="true" />
                Load sample
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={pattern === '' && input === ''}
                onClick={() => {
                  applyPreset({ pattern: '', flags: 'g', input: '' });
                }}
              >
                <Eraser aria-hidden="true" />
                Clear
              </Button>
            </>
          }
        />
      </Card>

      <div className="flex flex-col gap-3">
        <p
          role="status"
          aria-live="polite"
          className={cn(
            'font-mono text-xs',
            outcome?.status === 'timeout' ? 'text-warning' : 'text-fg-muted',
          )}
        >
          {status}
        </p>
        {outcome?.status === 'timeout' && (
          <Alert variant="warning" title="Pattern timed out">
            Matching took longer than {REGEX_TIMEOUT_MS} ms, so the worker was stopped. This usually
            means catastrophic backtracking — e.g. nested quantifiers like{' '}
            <code className="font-mono">(a+)+</code>. Avoid repeating a group that can itself match
            the same text in many ways (use <code className="font-mono">a+</code> instead of{' '}
            <code className="font-mono">(a+)+</code>) and make alternatives mutually exclusive.
          </Alert>
        )}
        {outcome?.status === 'error' && (
          <Alert variant="danger" title="The regex worker failed">
            {outcome.message}
          </Alert>
        )}
      </div>

      <Tabs
        label="Results"
        value={tab}
        onValueChange={setTab}
        items={[
          {
            value: 'matches',
            label: 'Matches',
            content: (
              <div
                className={cn('flex flex-col gap-4 transition-opacity', isStale && 'opacity-60')}
              >
                <MatchPreview input={input} matches={result?.matches ?? null} />
                {result && <MatchList matches={result.matches} truncated={result.truncated} />}
              </div>
            ),
          },
          {
            value: 'replace',
            label: 'Replace',
            content: (
              <div
                className={cn('flex flex-col gap-4 transition-opacity', isStale && 'opacity-60')}
              >
                <TextField
                  label="Replacement"
                  placeholder="$<user> at $<domain>"
                  value={replacement}
                  hint={`Supports $1…$99, $<name>, $& (whole match), $\` / $' (before / after) and $$.${flags.includes('g') ? '' : ' Without the g flag only the first match is replaced.'}`}
                  onChange={(event) => {
                    setReplacement(event.currentTarget.value);
                  }}
                />
                <CodeBlock
                  title="Result"
                  label="Replacement result"
                  code={result?.replaced ?? input}
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

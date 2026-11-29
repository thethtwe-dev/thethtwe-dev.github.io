import { cn } from '@/utils/cn';

import { buildSegments, type RegexMatch } from '../logic/regex';

/** Test string with each match highlighted (alternating shades) and zero-length matches marked. */
export function MatchPreview({
  input,
  matches,
}: {
  input: string;
  matches: readonly RegexMatch[] | null;
}) {
  const segments = matches
    ? buildSegments(input, matches)
    : [{ kind: 'text' as const, text: input }];
  return (
    <pre
      tabIndex={0}
      aria-label="Highlighted matches"
      className="relative max-h-80 min-h-16 overflow-auto rounded-lg border border-border bg-surface-muted/40 p-3 font-mono text-[13px] leading-6 break-all whitespace-pre-wrap text-fg"
    >
      {input === '' ? (
        <span className="text-fg-subtle">Your test string appears here.</span>
      ) : (
        segments.map((segment, index) => {
          if (segment.kind === 'text') return <span key={index}>{segment.text}</span>;
          if (segment.kind === 'empty') {
            return (
              <mark
                key={index}
                title={`Match ${segment.match + 1} (empty)`}
                className="mx-px inline-block h-4 w-0.5 translate-y-0.5 rounded-full bg-warning align-baseline"
              >
                <span className="sr-only">(empty match {segment.match + 1})</span>
              </mark>
            );
          }
          return (
            <mark
              key={index}
              title={`Match ${segment.match + 1}`}
              className={cn(
                'rounded-sm text-fg',
                segment.match % 2 === 0 ? 'bg-accent/30' : 'bg-accent/15 ring-1 ring-accent/40',
              )}
            >
              {segment.text}
            </mark>
          );
        })
      )}
    </pre>
  );
}

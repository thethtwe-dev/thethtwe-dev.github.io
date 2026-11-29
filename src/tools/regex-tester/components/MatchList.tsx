import { CopyButton } from '@/components/ui/CopyButton';

import type { RegexMatch } from '../logic/regex';

/** Matches beyond this are summarized rather than rendered. */
const MAX_LISTED = 500;

const show = (value: string) => (value === '' ? '∅ empty' : value);

/** Every match with its range, text, numbered groups ($1…) and named groups ($<name>). */
export function MatchList({
  matches,
  truncated,
}: {
  matches: readonly RegexMatch[];
  truncated: boolean;
}) {
  if (matches.length === 0) {
    return <p className="px-1 text-sm text-fg-muted">No matches.</p>;
  }
  const listed = matches.slice(0, MAX_LISTED);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-fg-muted">
          {matches.length.toLocaleString('en-US')}
          {truncated && '+'} {matches.length === 1 ? 'match' : 'matches'}
          {matches.length > MAX_LISTED && ` · showing the first ${MAX_LISTED}`}
        </p>
        <CopyButton
          value={matches.map((match) => match.text).join('\n')}
          label="Copy all matches"
        />
      </div>
      <ol
        aria-label="Matches"
        className="divide-y divide-border overflow-hidden rounded-lg border border-border"
      >
        {listed.map((match) => (
          <li key={match.index} className="flex flex-col gap-2 px-4 py-3">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs text-fg-subtle">
                  #{match.index + 1} · {match.start}–{match.end}
                </p>
                <p className="mt-0.5 font-mono text-sm break-all whitespace-pre-wrap text-fg">
                  {show(match.text)}
                </p>
              </div>
              <CopyButton iconOnly value={match.text} label={`Copy match ${match.index + 1}`} />
            </div>
            {match.groups.length > 0 && (
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-md bg-surface-muted/50 px-3 py-2 font-mono text-xs">
                {match.groups.map((group) => (
                  <div key={group.number} className="contents">
                    <dt className="text-accent">
                      ${group.number}
                      {group.name && <span className="text-fg-muted"> $&lt;{group.name}&gt;</span>}
                    </dt>
                    <dd className="break-all whitespace-pre-wrap text-fg">
                      {group.value === undefined ? (
                        <span className="text-fg-subtle">undefined</span>
                      ) : (
                        show(group.value)
                      )}
                      {group.start !== null && (
                        <span className="text-fg-subtle">
                          {' '}
                          · {group.start}–{group.end}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

import { formatBytes } from '@/utils/format';

import { formatDuration, READING_WPM, SPEAKING_WPM, type TextStats } from '../logic/stats';

const count = (value: number) => value.toLocaleString('en-US');

export function StatsGrid({ stats }: { stats: TextStats }) {
  const items = [
    { label: 'Words', value: count(stats.words) },
    { label: 'Characters', value: count(stats.characters) },
    { label: 'Characters (no spaces)', value: count(stats.charactersNoSpaces) },
    { label: 'Sentences', value: count(stats.sentences) },
    { label: 'Paragraphs', value: count(stats.paragraphs) },
    { label: 'Lines', value: count(stats.lines) },
    { label: 'Non-empty lines', value: count(stats.nonEmptyLines) },
    {
      label: 'UTF-8 size',
      value: formatBytes(stats.bytes),
      detail: stats.bytes >= 1024 ? `${count(stats.bytes)} bytes` : undefined,
    },
    {
      label: 'Reading time',
      value: formatDuration(stats.readingSeconds),
      detail: `at ${String(READING_WPM)} wpm`,
    },
    {
      label: 'Speaking time',
      value: formatDuration(stats.speakingSeconds),
      detail: `at ${String(SPEAKING_WPM)} wpm`,
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border border-border bg-surface px-3 py-2.5">
          <dt className="text-xs text-fg-muted">{item.label}</dt>
          <dd className="mt-1 font-mono text-lg font-medium text-fg tabular-nums">{item.value}</dd>
          {item.detail !== undefined && (
            <dd className="font-mono text-xs text-fg-subtle tabular-nums">{item.detail}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

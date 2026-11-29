import type { Segment } from '../logic/inline';

interface LineTextProps {
  text: string;
  segments?: Segment[] | undefined;
  tone: 'added' | 'removed' | 'none';
}

const MARK_CLASSES = {
  added: 'rounded-sm bg-accent/30 text-fg',
  removed: 'rounded-sm bg-danger/30 text-fg',
  none: '',
} as const;

/** A line's text with word-level changes wrapped in <mark> (React elements only). */
export function LineText({ text, segments, tone }: LineTextProps) {
  if (!segments || tone === 'none') return <>{text === '' ? ' ' : text}</>;
  return (
    <>
      {segments.map((segment, index) =>
        segment.changed ? (
          <mark key={index} className={MARK_CLASSES[tone]}>
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
      {text === '' && ' '}
    </>
  );
}

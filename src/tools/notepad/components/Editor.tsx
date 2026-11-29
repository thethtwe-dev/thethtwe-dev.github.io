import {
  type ChangeEvent,
  type KeyboardEvent,
  type RefObject,
  type SyntheticEvent,
  useLayoutEffect,
  useRef,
} from 'react';

import { SENSITIVE_FIELD_PROPS } from '@/components/ui/fieldStyles';
import { cn } from '@/utils/cn';

import type { Match } from '../logic/search';
import type { EditorFont, EditorSize } from '../logic/storage';

interface EditorProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  label: string;
  text: string;
  font: EditorFont;
  size: EditorSize;
  wrap: boolean;
  /** Fill the available height (focus mode) instead of a fixed share of the viewport. */
  fill: boolean;
  /** The current find match, drawn behind the text (a textarea hides its selection when blurred). */
  highlight: Match | null;
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onSelect: (event: SyntheticEvent<HTMLTextAreaElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
}

const SIZE_CLASSES: Readonly<Record<EditorSize, string>> = {
  s: 'text-sm leading-6',
  m: 'text-base leading-7',
  l: 'text-lg leading-8',
};

/**
 * Plain-text editor: a native <textarea> (paste is always plain text) over an aria-hidden mirror
 * with identical metrics. The mirror only exists while a find match is highlighted; it copies the
 * textarea's scroll position and paints the match behind the transparent textarea background.
 */
export function Editor({
  textareaRef,
  label,
  text,
  font,
  size,
  wrap,
  fill,
  highlight,
  onChange,
  onSelect,
  onKeyDown,
}: EditorProps) {
  const mirrorRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLElement>(null);

  const shared = cn(
    'relative m-0 size-full [scrollbar-gutter:stable] px-4 py-3 [tab-size:4] [grid-area:1/1]',
    font === 'mono' ? 'font-mono' : 'font-sans',
    SIZE_CLASSES[size],
    wrap ? 'wrap-break-word whitespace-pre-wrap' : 'whitespace-pre',
  );

  function syncMirror() {
    const textarea = textareaRef.current;
    const mirror = mirrorRef.current;
    if (!textarea || !mirror) return;
    mirror.scrollTop = textarea.scrollTop;
    mirror.scrollLeft = textarea.scrollLeft;
  }

  // Bring the highlighted match into view — unless the user is typing in the editor itself.
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    const mark = markRef.current;
    if (!textarea || !mark) return;
    if (document.activeElement !== textarea) {
      const top = mark.offsetTop;
      if (
        top < textarea.scrollTop ||
        top + mark.offsetHeight > textarea.scrollTop + textarea.clientHeight
      ) {
        textarea.scrollTop = Math.max(0, top - textarea.clientHeight / 3);
      }
      const left = mark.offsetLeft;
      if (
        left < textarea.scrollLeft ||
        left + mark.offsetWidth > textarea.scrollLeft + textarea.clientWidth
      ) {
        textarea.scrollLeft = Math.max(0, left - textarea.clientWidth / 3);
      }
    }
    const mirror = mirrorRef.current;
    if (mirror) {
      mirror.scrollTop = textarea.scrollTop;
      mirror.scrollLeft = textarea.scrollLeft;
    }
  }, [highlight, text, wrap, size, font, textareaRef]);

  return (
    <div
      className={cn(
        'grid overflow-hidden rounded-lg border border-border bg-surface shadow-xs focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent',
        fill ? 'min-h-0 flex-1' : 'h-[60vh] min-h-72',
      )}
    >
      {highlight && (
        <div
          ref={mirrorRef}
          aria-hidden="true"
          data-testid="find-highlight"
          className={cn(shared, 'pointer-events-none overflow-hidden text-transparent select-none')}
        >
          {text.slice(0, highlight.start)}
          <mark ref={markRef} className="rounded-sm bg-accent/35 text-transparent">
            {text.slice(highlight.start, highlight.end)}
          </mark>
          {text.slice(highlight.end)}{' '}
        </div>
      )}
      <textarea
        {...SENSITIVE_FIELD_PROPS}
        ref={textareaRef}
        aria-label={label}
        placeholder="Start typing… Notes stay in this browser."
        value={text}
        wrap={wrap ? 'soft' : 'off'}
        onChange={onChange}
        onSelect={onSelect}
        onKeyDown={onKeyDown}
        onScroll={syncMirror}
        className={cn(
          shared,
          'resize-none overflow-auto overscroll-contain border-0 bg-transparent text-fg placeholder:text-fg-subtle focus-visible:outline-none',
        )}
      />
    </div>
  );
}

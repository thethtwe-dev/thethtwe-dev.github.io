import { stripHtml } from './html';

/** Every cleaner returns the new text and a short status message for the UI. */
export interface TransformResult {
  text: string;
  message: string;
}

const LINE_BREAK = /\r\n|\r|\n/;

function plural(count: number, word: string): string {
  return `${String(count)} ${word}${count === 1 ? '' : 's'}`;
}

/** Split into lines, remembering the line-break style and whether the text ended with one. */
function toLines(text: string): { lines: string[]; join: (lines: string[]) => string } {
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const trailing = /(?:\r\n|\r|\n)$/.test(text);
  const body = trailing ? text.replace(/(?:\r\n|\r|\n)$/, '') : text;
  return {
    lines: text === '' ? [] : body.split(LINE_BREAK),
    join: (lines) => lines.join(newline) + (trailing && lines.length > 0 ? newline : ''),
  };
}

export function trimLines(text: string): TransformResult {
  const { lines, join } = toLines(text);
  let changed = 0;
  const next = lines.map((line) => {
    const trimmed = line.trim();
    if (trimmed !== line) changed += 1;
    return trimmed;
  });
  return {
    text: join(next),
    message: changed === 0 ? 'No lines needed trimming' : `Trimmed ${plural(changed, 'line')}`,
  };
}

export function collapseSpaces(text: string): TransformResult {
  let runs = 0;
  // Runs of 2+ spaces/tabs between non-space characters become one space; line breaks stay.
  const next = text.replace(/(?<=\S)[^\S\r\n]{2,}(?=\S)|\t/g, () => {
    runs += 1;
    return ' ';
  });
  return {
    text: next,
    message: runs === 0 ? 'No extra spaces found' : `Collapsed ${plural(runs, 'run')} of spaces`,
  };
}

export function removeEmptyLines(text: string): TransformResult {
  const { lines, join } = toLines(text);
  const next = lines.filter((line) => line.trim() !== '');
  const removed = lines.length - next.length;
  return {
    text: join(next),
    message: removed === 0 ? 'No empty lines found' : `Removed ${plural(removed, 'empty line')}`,
  };
}

/** Keeps the first occurrence of each non-empty line, in order. Blank lines are left alone. */
export function removeDuplicateLines(text: string, caseSensitive: boolean): TransformResult {
  const { lines, join } = toLines(text);
  const seen = new Set<string>();
  const next = lines.filter((line) => {
    if (line.trim() === '') return true;
    const key = caseSensitive ? line : line.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const removed = lines.length - next.length;
  return {
    text: join(next),
    message:
      removed === 0 ? 'No duplicate lines found' : `Removed ${plural(removed, 'duplicate line')}`,
  };
}

export type SortOrder = 'az' | 'za' | 'length';

export const SORT_LABELS: Readonly<Record<SortOrder, string>> = {
  az: 'A → Z',
  za: 'Z → A',
  length: 'shortest → longest',
};

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Natural, case-insensitive sort (item2 before item10); stable for equal lines. */
export function sortLines(text: string, order: SortOrder): TransformResult {
  const { lines, join } = toLines(text);
  const next = [...lines].sort((a, b) => {
    if (order === 'length') return Array.from(a).length - Array.from(b).length;
    const result = collator.compare(a, b);
    return order === 'az' ? result : -result;
  });
  return {
    text: join(next),
    message: `Sorted ${plural(lines.length, 'line')} ${SORT_LABELS[order]}`,
  };
}

export function reverseLines(text: string): TransformResult {
  const { lines, join } = toLines(text);
  return { text: join([...lines].reverse()), message: `Reversed ${plural(lines.length, 'line')}` };
}

export function stripHtmlTags(text: string): TransformResult {
  const { text: next, removed } = stripHtml(text);
  return {
    text: next,
    message: removed === 0 ? 'No HTML tags found' : `Removed ${plural(removed, 'HTML tag')}`,
  };
}

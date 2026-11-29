export type PageRangeResult = { ok: true; pages: number[] } | { ok: false; error: string };

/** Hyphen, en dash, em dash and minus sign are all accepted as range separators. */
const DASH = /[-–—−]/;
const NUMBER = /^\d+$/;

function plural(count: number, word: string): string {
  return `${String(count)} ${word}${count === 1 ? '' : 's'}`;
}

/**
 * Parse a page selection such as `1-3, 5, 8-10` (1-based, inclusive) against a document with
 * `pageCount` pages. `7-` means "7 to the end". Overlaps are merged; the result is sorted and
 * unique. Strict: anything else is an error with a message that says what to fix.
 * A single trailing comma is tolerated so the field doesn't flash an error while typing.
 */
export function parsePageRanges(input: string, pageCount: number): PageRangeResult {
  const text = input.trim().replace(/,\s*$/, '');
  if (text === '') return { ok: false, error: 'Enter the pages to use, for example 1-3, 5.' };

  const selected = new Set<number>();
  for (const rawPart of text.split(',')) {
    const part = rawPart.trim();
    if (part === '') return { ok: false, error: 'Remove the empty entry between commas.' };

    const pieces = part.split(DASH).map((piece) => piece.trim());
    let start: number;
    let end: number;
    if (pieces.length === 1) {
      const [single = ''] = pieces;
      if (!NUMBER.test(single)) return { ok: false, error: `“${part}” is not a page number.` };
      start = end = Number(single);
    } else if (pieces.length === 2) {
      const [from = '', to = ''] = pieces;
      if (!NUMBER.test(from) || (to !== '' && !NUMBER.test(to))) {
        return { ok: false, error: `“${part}” is not a valid range. Use a form like 2-5.` };
      }
      start = Number(from);
      end = to === '' ? pageCount : Number(to);
    } else {
      return { ok: false, error: `“${part}” is not a valid range. Use a form like 2-5.` };
    }

    if (start < 1 || end < 1) return { ok: false, error: 'Page numbers start at 1.' };
    if (start > end) {
      return {
        ok: false,
        error: `“${part}” is backwards. Write it as ${String(end)}-${String(start)}.`,
      };
    }
    if (end > pageCount) {
      return {
        ok: false,
        error: `Page ${String(end)} doesn’t exist. This PDF has ${plural(pageCount, 'page')}.`,
      };
    }
    for (let page = start; page <= end; page += 1) selected.add(page);
  }

  return { ok: true, pages: [...selected].sort((a, b) => a - b) };
}

export type SplitMode = 'extract' | 'remove';

/**
 * 0-based indices of the pages that go into the output: the selection itself (extract) or
 * every other page (remove). `null` selection = all pages (extract only, e.g. to rotate).
 */
export function pagesToKeep(
  selected: readonly number[] | null,
  pageCount: number,
  mode: SplitMode,
): number[] {
  const all = Array.from({ length: pageCount }, (_, index) => index);
  if (selected === null) return mode === 'extract' ? all : [];
  const chosen = new Set(selected.map((page) => page - 1));
  return all.filter((index) => (mode === 'extract' ? chosen.has(index) : !chosen.has(index)));
}

/** Compact description of 1-based pages: `[1,2,3,5,8,9]` → `1–3, 5, 8–9`. */
export function describePages(pages: readonly number[]): string {
  const parts: string[] = [];
  let index = 0;
  while (index < pages.length) {
    const start = pages[index] ?? 0;
    let end = start;
    while (pages[index + 1] === end + 1) {
      end += 1;
      index += 1;
    }
    parts.push(start === end ? String(start) : `${String(start)}–${String(end)}`);
    index += 1;
  }
  return parts.join(', ');
}

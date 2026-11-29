import { unicodeToZawgyi, zawgyiToUnicode } from '../vendor/myanmar-tools/converter';
import { zawgyiProbability } from '../vendor/myanmar-tools/detector';
import { type Detection, hasMyanmar } from './detect';

export type Direction = 'auto' | 'z2u' | 'u2z';

/**
 * What to do with each line:
 * - `z2u` / `u2z`: convert every Myanmar line;
 * - `fix-mixed`: convert only the lines that look like Zawgyi to Unicode (mixed documents);
 * - `none`: nothing to convert.
 */
export type Plan = 'z2u' | 'u2z' | 'fix-mixed' | 'none';

export function planFor(direction: Direction, detection: Detection): Plan {
  if (direction !== 'auto') return direction;
  switch (detection.encoding) {
    case 'zawgyi':
      return 'z2u';
    case 'unicode':
      return 'u2z';
    case 'mixed':
      return 'fix-mixed';
    case 'none':
      return 'none';
  }
}

/** The encoding the output is in (for labels, font notes and download names). */
export function outputEncoding(plan: Plan): 'unicode' | 'zawgyi' | null {
  if (plan === 'u2z') return 'zawgyi';
  if (plan === 'none') return null;
  return 'unicode';
}

/** Convert one line (no line breaks). Lines without Myanmar characters are returned untouched. */
export function convertLine(line: string, plan: Plan): string {
  if (plan === 'none' || !hasMyanmar(line)) return line;
  if (plan === 'z2u') return zawgyiToUnicode(line);
  if (plan === 'u2z') return unicodeToZawgyi(line);
  return zawgyiProbability(line) > 0.5 ? zawgyiToUnicode(line) : line;
}

export interface ConversionResult {
  text: string;
  /** Lines whose text changed. */
  changedLines: number;
  totalLines: number;
}

export interface ConvertOptions {
  signal?: AbortSignal;
  /** Lines that must be copied verbatim (e.g. subtitle timestamps), by index. */
  keep?: (index: number) => boolean;
  /** Lines per slice before yielding to the browser. */
  chunkSize?: number;
  onProgress?: (done: number, total: number) => void;
}

/** Split into lines, keeping each line's own terminator so CRLF/LF are preserved exactly. */
export function splitKeepingEnds(text: string): { lines: string[]; ends: string[] } {
  const lines: string[] = [];
  const ends: string[] = [];
  const pattern = /\r\n|\r|\n/g;
  let start = 0;
  for (const match of text.matchAll(pattern)) {
    lines.push(text.slice(start, match.index));
    ends.push(match[0]);
    start = match.index + match[0].length;
  }
  lines.push(text.slice(start));
  ends.push('');
  return { lines, ends };
}

function yieldToBrowser(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (signal?.aborted) reject(new DOMException('Conversion cancelled', 'AbortError'));
      else resolve();
    }, 0);
  });
}

/**
 * Convert text line by line, yielding to the browser between slices so long files never
 * freeze the page; aborts (rejects with AbortError) when `signal` fires.
 */
export async function convertText(
  text: string,
  plan: Plan,
  { signal, keep, chunkSize = 1500, onProgress }: ConvertOptions = {},
): Promise<ConversionResult> {
  const { lines, ends } = splitKeepingEnds(text);
  let output = '';
  let changedLines = 0;
  for (let index = 0; index < lines.length; index += 1) {
    if (index > 0 && index % chunkSize === 0) {
      onProgress?.(index, lines.length);
      await yieldToBrowser(signal);
    }
    const line = lines[index] ?? '';
    const converted = keep?.(index) ? line : convertLine(line, plan);
    if (converted !== line) changedLines += 1;
    output += converted + (ends[index] ?? '');
  }
  onProgress?.(lines.length, lines.length);
  return { text: output, changedLines, totalLines: text === '' ? 0 : lines.length };
}

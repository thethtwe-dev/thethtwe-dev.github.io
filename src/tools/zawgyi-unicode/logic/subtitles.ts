import type { TextFormat } from './files';

/** SRT `00:01:02,345 --> 00:01:04,000` or WebVTT `01:02.345 --> 01:04.000 align:start`. */
const TIMING =
  /^\s*(?:\d{1,2}:)?\d{1,2}:\d{2}[,.]\d{1,3}\s+-->\s+(?:\d{1,2}:)?\d{1,2}:\d{2}[,.]\d{1,3}/;
const CUE_NUMBER = /^\s*\d+\s*$/;

export function isTimingLine(line: string): boolean {
  return TIMING.test(line);
}

/**
 * Which lines of a subtitle file are structure, not dialogue, and must be kept byte-for-byte:
 * - SRT: cue numbers and timing lines;
 * - WebVTT: the WEBVTT header block, NOTE / STYLE / REGION blocks, cue identifiers and timing
 *   lines (with their cue settings).
 * Dialogue lines (and every line of other formats) are converted.
 */
export function structuralLines(lines: readonly string[], format: TextFormat): boolean[] {
  const keep = lines.map(() => false);
  if (format !== 'srt' && format !== 'vtt') return keep;

  let block: 'header' | 'meta' | 'cue' | null = format === 'vtt' ? 'header' : null;
  let blockStart = true;
  lines.forEach((line, index) => {
    if (line.trim() === '') {
      if (block !== 'header' || index > 0) block = null;
      blockStart = true;
      return;
    }
    if (blockStart) {
      blockStart = false;
      if (format === 'vtt' && /^(?:NOTE|STYLE|REGION)(?:\s|$)/.test(line)) block = 'meta';
      else if (block !== 'header') block = 'cue';
    }
    if (block === 'header' || block === 'meta' || isTimingLine(line)) {
      keep[index] = true;
      return;
    }
    // A cue number / identifier is the line right before the timing line.
    const next = lines[index + 1];
    if (next !== undefined && isTimingLine(next) && (format === 'vtt' || CUE_NUMBER.test(line))) {
      keep[index] = true;
    }
  });
  return keep;
}

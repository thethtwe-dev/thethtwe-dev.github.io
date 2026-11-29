import { graphemes, type SegmentOptions, sentenceCount, words } from '@/utils/segment';

export const READING_WPM = 200;
export const SPEAKING_WPM = 130;

export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  lines: number;
  nonEmptyLines: number;
  paragraphs: number;
  sentences: number;
  bytes: number;
  readingSeconds: number;
  speakingSeconds: number;
}

const LINE_BREAK = /\r\n|\r|\n/;
const WHITESPACE = /^\s+$/u;

/** UTF-8 encoded size without allocating (lone surrogates encode as U+FFFD: 3 bytes). */
export function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/** Lines as an editor shows them, ignoring one trailing line break ("a\n" is one line). */
export function splitLines(text: string): string[] {
  if (text === '') return [];
  return text.replace(/(?:\r\n|\r|\n)$/, '').split(LINE_BREAK);
}

export function computeStats(text: string, options: SegmentOptions = {}): TextStats {
  const characters = graphemes(text, options);
  const wordCount = words(text, options).length;
  const lines = splitLines(text);
  const paragraphs = text
    .split(/(?:\r\n|\r|\n)[^\S\r\n]*(?:\r\n|\r|\n)/)
    .filter((block) => block.trim() !== '');

  return {
    words: wordCount,
    characters: characters.length,
    charactersNoSpaces: characters.filter((character) => !WHITESPACE.test(character)).length,
    lines: lines.length,
    nonEmptyLines: lines.filter((line) => line.trim() !== '').length,
    paragraphs: paragraphs.length,
    sentences: sentenceCount(text, options),
    bytes: utf8ByteLength(text),
    readingSeconds: Math.round((wordCount / READING_WPM) * 60),
    speakingSeconds: Math.round((wordCount / SPEAKING_WPM) * 60),
  };
}

/** `0` → "0 sec", `45` → "45 sec", `150` → "2 min 30 sec", `3720` → "1 h 2 min". */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  if (seconds < 60) return `${String(seconds)} sec`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0)
    return minutes > 0 ? `${String(hours)} h ${String(minutes)} min` : `${String(hours)} h`;
  const rest = seconds % 60;
  return rest > 0 ? `${String(minutes)} min ${String(rest)} sec` : `${String(minutes)} min`;
}

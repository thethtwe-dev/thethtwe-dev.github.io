/**
 * Unicode-aware text segmentation. Uses `Intl.Segmenter` (dictionary-based word breaking for
 * scripts without spaces, e.g. Chinese, Thai, Burmese) when available, with regex fallbacks
 * for older browsers. `Intl.Segmenter` support can be switched off for tests.
 */

export interface SegmentOptions {
  /** Defaults to using `Intl.Segmenter` when the runtime provides it. */
  useSegmenter?: boolean;
}

const HYPHENS = new Set(['-', '\u2010', '\u2011']);
const WORD_FALLBACK = /[\p{L}\p{M}\p{N}]+(?:[-'’.\u2010\u2011][\p{L}\p{M}\p{N}]+)*/gu;
const GRAPHEME_FALLBACK = /\P{M}\p{M}*|\p{M}+/gu;
const SENTENCE_FALLBACK = /[^.!?。！？။]+(?:[.!?。！？။]+|$)/gu;
const HAS_WORD_CHARACTER = /[\p{L}\p{N}]/u;

let segmenters:
  { word: Intl.Segmenter; grapheme: Intl.Segmenter; sentence: Intl.Segmenter } | null | undefined;

function getSegmenters() {
  if (segmenters !== undefined) return segmenters;
  segmenters =
    typeof Intl.Segmenter === 'function'
      ? {
          word: new Intl.Segmenter(undefined, { granularity: 'word' }),
          grapheme: new Intl.Segmenter(undefined, { granularity: 'grapheme' }),
          sentence: new Intl.Segmenter(undefined, { granularity: 'sentence' }),
        }
      : null;
  return segmenters;
}

function native(options: SegmentOptions) {
  return options.useSegmenter === false ? null : getSegmenters();
}

/**
 * Words in reading order. Hyphenated compounds ("e-mail", "state-of-the-art") count as one
 * word, as in word processors; the segmenter alone would split them.
 */
export function words(text: string, options: SegmentOptions = {}): string[] {
  const segmenter = native(options);
  if (!segmenter) return text.match(WORD_FALLBACK) ?? [];

  const result: string[] = [];
  let joinNext = false;
  let previousWasWord = false;
  for (const { segment, isWordLike } of segmenter.word.segment(text)) {
    if (isWordLike) {
      const last = result.length - 1;
      if (joinNext && last >= 0) result[last] = `${result[last] ?? ''}-${segment}`;
      else result.push(segment);
      previousWasWord = true;
      joinNext = false;
    } else {
      joinNext = previousWasWord && HYPHENS.has(segment);
      previousWasWord = false;
    }
  }
  return result;
}

/** Number of user-perceived characters (grapheme clusters: "👨‍👩‍👧" and "é" are one each). */
export function graphemes(text: string, options: SegmentOptions = {}): string[] {
  const segmenter = native(options);
  if (!segmenter) return text.match(GRAPHEME_FALLBACK) ?? [];
  return Array.from(segmenter.grapheme.segment(text), ({ segment }) => segment);
}

/**
 * Sentences that contain at least one letter or digit. Counted per paragraph (blank lines
 * separate paragraphs) with single line breaks joined, so hard-wrapped prose such as a pasted
 * email isn't counted as one sentence per line.
 */
export function sentenceCount(text: string, options: SegmentOptions = {}): number {
  const segmenter = native(options);
  let total = 0;
  for (const paragraph of text.split(/(?:\r\n|\r|\n)[^\S\r\n]*(?:\r\n|\r|\n)/)) {
    const joined = paragraph.replace(/\s*(?:\r\n|\r|\n)\s*/g, ' ');
    const parts = segmenter
      ? Array.from(segmenter.sentence.segment(joined), ({ segment }) => segment)
      : (joined.match(SENTENCE_FALLBACK) ?? []);
    total += parts.filter((part) => HAS_WORD_CHARACTER.test(part)).length;
  }
  return total;
}

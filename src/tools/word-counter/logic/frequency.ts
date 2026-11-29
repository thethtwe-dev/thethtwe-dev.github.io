import { type SegmentOptions, words } from '@/utils/segment';

/**
 * Common English function words, hidden from Top Words when "Ignore common words" is on
 * (together with single Latin letters).
 */
export const STOP_WORDS: ReadonlySet<string> = new Set(
  (
    'a about above after again against all am an and any are as at be because been before ' +
    'being below between both but by can could did do does doing down during each few for ' +
    'from further had has have having he her here hers herself him himself his how i if in ' +
    'into is it its itself just me more most my myself no nor not now of off on once only or ' +
    'other our ours ourselves out over own same she should so some such than that the their ' +
    'theirs them themselves then there these they this those through to too under until up ' +
    'very was we were what when where which while who whom why will with would you your ' +
    "yours yourself yourselves it's don't i'm you're we're they're that's there's can't won't " +
    "isn't aren't wasn't weren't doesn't didn't i've you've we've they've i'll you'll we'll"
  ).split(' '),
);

export interface WordFrequency {
  word: string;
  count: number;
}

const DIGITS_ONLY = /^[\p{N}.,]+$/u;

/** Most frequent words (case-insensitive, curly apostrophes normalised, numbers excluded). */
export function topWords(
  text: string,
  {
    ignoreStopWords = false,
    limit = 10,
    ...options
  }: SegmentOptions & {
    ignoreStopWords?: boolean;
    limit?: number;
  } = {},
): WordFrequency[] {
  const counts = new Map<string, number>();
  for (const raw of words(text, options)) {
    const word = raw.toLowerCase().replace(/’/g, "'");
    if (DIGITS_ONLY.test(word)) continue;
    // Single Latin letters ("b" from <b>, list markers) are noise in English text.
    if (ignoreStopWords && (STOP_WORDS.has(word) || /^[a-z]$/.test(word))) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, limit);
}

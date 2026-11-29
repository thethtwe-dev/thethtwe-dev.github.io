import { zawgyiProbability } from '../vendor/myanmar-tools/detector';

export type Encoding = 'unicode' | 'zawgyi' | 'mixed' | 'none';
export type Confidence = 'high' | 'medium' | 'low';

export interface Detection {
  encoding: Encoding;
  /** P(Zawgyi) for the whole text; null when it has no Myanmar characters. */
  probability: number | null;
  confidence: Confidence;
  zawgyiLines: number;
  unicodeLines: number;
}

/** Myanmar, Myanmar Extended-A and Extended-B blocks. */
const MYANMAR = /[\u1000-\u109f\uaa60-\uaa7f\ua9e0-\ua9ff]/u;
const MYANMAR_GLOBAL = /[\u1000-\u109f\uaa60-\uaa7f\ua9e0-\ua9ff]/gu;

/** A line needs this many Myanmar characters before its own verdict counts towards "Mixed". */
const MIN_LINE_SIGNAL = 6;
/** Per-line verdicts must be at least this sure. */
const LINE_THRESHOLD = 0.95;
/** The minority encoding must cover this share of decided lines to call the text mixed. */
const MIXED_SHARE = 0.1;

export function hasMyanmar(text: string): boolean {
  return MYANMAR.test(text);
}

export function confidenceOf(probability: number): Confidence {
  const certainty = Math.max(probability, 1 - probability);
  return certainty >= 0.99 ? 'high' : certainty >= 0.9 ? 'medium' : 'low';
}

/**
 * Classify text as Unicode, Zawgyi, mixed or non-Myanmar with Google's Markov-chain detector.
 * Lines are also scored separately so documents that mix both encodings are recognised.
 * Very short Myanmar text is often valid in both encodings, which shows as low confidence.
 */
export function detectEncoding(text: string): Detection {
  const probability = zawgyiProbability(text);
  if (probability === Number.NEGATIVE_INFINITY) {
    return {
      encoding: 'none',
      probability: null,
      confidence: 'high',
      zawgyiLines: 0,
      unicodeLines: 0,
    };
  }

  let zawgyiLines = 0;
  let unicodeLines = 0;
  for (const line of text.split(/\r\n|\r|\n/)) {
    if ((line.match(MYANMAR_GLOBAL)?.length ?? 0) < MIN_LINE_SIGNAL) continue;
    const p = zawgyiProbability(line);
    if (p >= LINE_THRESHOLD) zawgyiLines += 1;
    else if (p <= 1 - LINE_THRESHOLD) unicodeLines += 1;
  }

  const decided = zawgyiLines + unicodeLines;
  const minority = Math.min(zawgyiLines, unicodeLines);
  if (minority > 0 && minority / decided >= MIXED_SHARE) {
    return { encoding: 'mixed', probability, confidence: 'high', zawgyiLines, unicodeLines };
  }
  return {
    encoding: probability > 0.5 ? 'zawgyi' : 'unicode',
    probability,
    confidence: confidenceOf(probability),
    zawgyiLines,
    unicodeLines,
  };
}

/** Human-readable confidence, e.g. "99.9% sure" or "Uncertain (62%) — pick a direction". */
export function describeDetection(detection: Detection): string {
  const { encoding, probability, confidence } = detection;
  if (encoding === 'none') return 'No Myanmar characters to convert.';
  if (encoding === 'mixed') {
    return `${String(detection.zawgyiLines)} Zawgyi and ${String(detection.unicodeLines)} Unicode lines.`;
  }
  const p = probability ?? 0;
  const certainty = Math.max(p, 1 - p) * 100;
  const percent = certainty >= 99.95 ? '>99.9' : certainty.toFixed(1);
  if (confidence === 'low') {
    return `Uncertain (${percent}%). Short text can be valid in both encodings — choose a direction.`;
  }
  return `${percent}% confidence${confidence === 'medium' ? ' — check the result' : ''}.`;
}

export interface Size {
  width: number;
  height: number;
}

export interface ResizeOptions {
  /** Upper bounds in pixels; `null` = unconstrained. */
  maxWidth: number | null;
  maxHeight: number | null;
  keepAspectRatio: boolean;
  /** Never make an image larger than its original size. */
  doNotUpscale: boolean;
}

/** Largest dimension accepted in the max width / height fields. */
export const MAX_DIMENSION = 16_384;

/**
 * Output size for an image under the resize options. With the aspect ratio locked the image
 * is scaled uniformly to fit inside the bounds; otherwise each bound is applied independently.
 * Results are whole pixels, at least 1×1.
 */
export function computeTargetSize(source: Size, options: ResizeOptions): Size {
  const { maxWidth, maxHeight } = options;
  if (maxWidth === null && maxHeight === null) return { ...source };

  if (options.keepAspectRatio) {
    const scales: number[] = [];
    if (maxWidth !== null) scales.push(maxWidth / source.width);
    if (maxHeight !== null) scales.push(maxHeight / source.height);
    let scale = Math.min(...scales);
    if (options.doNotUpscale) scale = Math.min(scale, 1);
    return {
      width: Math.max(1, Math.round(source.width * scale)),
      height: Math.max(1, Math.round(source.height * scale)),
    };
  }

  let width = maxWidth ?? source.width;
  let height = maxHeight ?? source.height;
  if (options.doNotUpscale) {
    width = Math.min(width, source.width);
    height = Math.min(height, source.height);
  }
  return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
}

/**
 * Largest canvas browsers reliably allocate: 32,767 px per side and 268 MP in Chrome and
 * Firefox (Safari may refuse less; the codec reports that separately).
 */
export const MAX_CANVAS_SIDE = 32_767;
export const MAX_CANVAS_PIXELS = 268_435_456;

export function canvasFits({ width, height }: Size): boolean {
  return (
    width <= MAX_CANVAS_SIDE && height <= MAX_CANVAS_SIDE && width * height <= MAX_CANVAS_PIXELS
  );
}

/** Parse a max width/height field: blank → null; otherwise a whole number 1–16384. */
export function parseDimension(input: string): { value: number | null; error: string | null } {
  const text = input.trim();
  if (text === '') return { value: null, error: null };
  if (!/^\d+$/.test(text)) return { value: null, error: 'Use a whole number of pixels.' };
  const value = Number(text);
  if (value < 1 || value > MAX_DIMENSION) {
    return { value: null, error: `Use 1–${MAX_DIMENSION.toLocaleString('en-US')} px.` };
  }
  return { value, error: null };
}

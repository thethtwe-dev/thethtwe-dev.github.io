export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  x: number;
  y: number;
}

export type PageSizeOption = 'fit' | 'a4' | 'letter';
export type OrientationOption = 'auto' | 'portrait' | 'landscape';
export type MarginOption = 'none' | 'small' | 'medium';

export interface PageOptions {
  pageSize: PageSizeOption;
  orientation: OrientationOption;
  margin: MarginOption;
}

export const DEFAULT_PAGE_OPTIONS: PageOptions = {
  pageSize: 'a4',
  orientation: 'auto',
  margin: 'small',
};

/** Portrait page sizes in PDF points (1 pt = 1/72 in). */
export const PAGE_SIZES: Readonly<Record<Exclude<PageSizeOption, 'fit'>, Size>> = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
};

/** Margins in points: none, 1/4 in, 1/2 in. */
export const MARGINS: Readonly<Record<MarginOption, number>> = { none: 0, small: 18, medium: 36 };

/** Images are treated as 96 DPI (CSS pixels): 1 px = 0.75 pt. */
export const POINTS_PER_PIXEL = 0.75;

/** PDF viewers (and the spec's implementation limits) cap pages at 14,400 pt (200 in). */
export const MAX_PAGE_SIDE = 14_400;

/**
 * Page size and image rectangle (PDF coordinates: origin bottom-left) for one image.
 * - `fit`: the page is the image's size (at 96 DPI) plus margins, scaled down if it would
 *   exceed the PDF page limit.
 * - A4 / Letter: the image is scaled to fit inside the margins and centred. `auto` orientation
 *   picks landscape for images wider than they are tall.
 */
export function layoutImagePage(image: Size, options: PageOptions): { page: Size; image: Rect } {
  const margin = MARGINS[options.margin];

  if (options.pageSize === 'fit') {
    let width = image.width * POINTS_PER_PIXEL;
    let height = image.height * POINTS_PER_PIXEL;
    const limit = MAX_PAGE_SIDE - 2 * margin;
    const scale = Math.min(1, limit / width, limit / height);
    width *= scale;
    height *= scale;
    return {
      page: { width: width + 2 * margin, height: height + 2 * margin },
      image: { x: margin, y: margin, width, height },
    };
  }

  const base = PAGE_SIZES[options.pageSize];
  const landscape =
    options.orientation === 'landscape' ||
    (options.orientation === 'auto' && image.width > image.height);
  const page = landscape ? { width: base.height, height: base.width } : { ...base };
  const scale = Math.min(
    (page.width - 2 * margin) / image.width,
    (page.height - 2 * margin) / image.height,
  );
  const width = image.width * scale;
  const height = image.height * scale;
  return {
    page,
    image: { x: (page.width - width) / 2, y: (page.height - height) / 2, width, height },
  };
}

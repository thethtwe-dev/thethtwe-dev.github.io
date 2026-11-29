import { describe, expect, it } from 'vitest';

import { LARGE_INPUT_BYTES, MAX_PDF_BYTES, moveItem, totalBytes, validateFiles } from './files';
import { layoutImagePage, MAX_PAGE_SIDE, PAGE_SIZES } from './layout';
import { describePages, pagesToKeep, parsePageRanges } from './ranges';

describe('parsePageRanges', () => {
  const ok = (input: string, count = 10) => {
    const result = parsePageRanges(input, count);
    if (!result.ok) throw new Error(result.error);
    return result.pages;
  };
  const error = (input: string, count = 10) => {
    const result = parsePageRanges(input, count);
    if (result.ok) throw new Error(`expected an error for ${input}`);
    return result.error;
  };

  it('parses single pages and inclusive ranges, sorted and unique', () => {
    expect(ok('1-3, 5, 8-10')).toEqual([1, 2, 3, 5, 8, 9, 10]);
    expect(ok('5,1-3,2-4')).toEqual([1, 2, 3, 4, 5]);
    expect(ok(' 7 ')).toEqual([7]);
    expect(ok('3 - 4')).toEqual([3, 4]);
    expect(ok('2–4')).toEqual([2, 3, 4]); // en dash
    expect(ok('8-')).toEqual([8, 9, 10]);
    expect(ok('4-4')).toEqual([4]);
    expect(ok('1-2,')).toEqual([1, 2]); // trailing comma while typing
  });

  it('explains syntax errors', () => {
    expect(error('')).toMatch(/enter the pages/i);
    expect(error('1,,2')).toMatch(/empty entry/i);
    expect(error('abc')).toMatch(/“abc” is not a page number/);
    expect(error('1.5')).toMatch(/not a page number/);
    expect(error('-3')).toMatch(/not a valid range/);
    expect(error('1-2-3')).toMatch(/not a valid range/);
    expect(error('2-x')).toMatch(/not a valid range/);
  });

  it('explains bounds errors', () => {
    expect(error('0')).toMatch(/start at 1/);
    expect(error('5-3')).toBe('“5-3” is backwards. Write it as 3-5.');
    expect(error('9-12')).toBe('Page 12 doesn’t exist. This PDF has 10 pages.');
    expect(error('2', 1)).toBe('Page 2 doesn’t exist. This PDF has 1 page.');
  });
});

describe('pagesToKeep', () => {
  it('extracts the selection or keeps everything else', () => {
    expect(pagesToKeep([1, 3], 4, 'extract')).toEqual([0, 2]);
    expect(pagesToKeep([1, 3], 4, 'remove')).toEqual([1, 3]);
    expect(pagesToKeep([1, 2, 3, 4], 4, 'remove')).toEqual([]);
    expect(pagesToKeep(null, 3, 'extract')).toEqual([0, 1, 2]);
    expect(pagesToKeep(null, 3, 'remove')).toEqual([]);
  });
});

describe('describePages', () => {
  it('collapses runs', () => {
    expect(describePages([1, 2, 3, 5, 8, 9])).toBe('1–3, 5, 8–9');
    expect(describePages([])).toBe('');
  });
});

describe('layoutImagePage', () => {
  it('fits a landscape photo on a landscape A4 page with margins, centred', () => {
    const { page, image } = layoutImagePage(
      { width: 4000, height: 3000 },
      { pageSize: 'a4', orientation: 'auto', margin: 'small' },
    );
    expect(page).toEqual({ width: PAGE_SIZES.a4.height, height: PAGE_SIZES.a4.width });
    // 4:3 on landscape A4 is height-limited: 595.28 − 2 × 18 = 559.28 pt tall.
    expect(image.height).toBeCloseTo(559.28);
    expect(image.width).toBeCloseTo((559.28 * 4) / 3);
    expect(image.x).toBeCloseTo((841.89 - image.width) / 2);
    expect(image.y).toBeCloseTo(18);
  });

  it('honours forced orientation and Letter size', () => {
    const { page, image } = layoutImagePage(
      { width: 4000, height: 3000 },
      { pageSize: 'letter', orientation: 'portrait', margin: 'none' },
    );
    expect(page).toEqual({ width: 612, height: 792 });
    expect(image.width).toBeCloseTo(612);
    expect(image.y).toBeCloseTo((792 - 459) / 2);
  });

  it('sizes "fit" pages to the image at 96 DPI plus margins', () => {
    expect(
      layoutImagePage(
        { width: 800, height: 600 },
        { pageSize: 'fit', orientation: 'auto', margin: 'medium' },
      ),
    ).toEqual({
      page: { width: 672, height: 522 },
      image: { x: 36, y: 36, width: 600, height: 450 },
    });
  });

  it('keeps huge "fit" pages within the PDF page limit', () => {
    const { page } = layoutImagePage(
      { width: 40_000, height: 10_000 },
      { pageSize: 'fit', orientation: 'auto', margin: 'none' },
    );
    expect(page.width).toBeCloseTo(MAX_PAGE_SIDE);
    expect(page.height).toBeCloseTo(MAX_PAGE_SIDE / 4);
  });
});

describe('validateFiles and helpers', () => {
  const file = (name: string, type: string, size = 100) => ({ name, type, size });

  it('accepts PDFs (also by extension) and rejects others with reasons', () => {
    const { accepted, rejected } = validateFiles(
      [
        file('a.pdf', 'application/pdf'),
        file('b.PDF', ''),
        file('c.docx', 'application/vnd.openxmlformats'),
        file('d.pdf', 'application/pdf', MAX_PDF_BYTES + 1),
      ],
      'pdf',
      0,
    );
    expect(accepted.map((item) => item.name)).toEqual(['a.pdf', 'b.PDF']);
    expect(rejected).toEqual([
      { name: 'c.docx', reason: 'Not a PDF file.' },
      { name: 'd.pdf', reason: 'Larger than 500 MiB.' },
    ]);
  });

  it('accepts images for the images tab', () => {
    const { accepted, rejected } = validateFiles(
      [file('a.webp', 'image/webp'), file('a.pdf', 'application/pdf')],
      'image',
      0,
    );
    expect(accepted).toHaveLength(1);
    expect(rejected[0]?.reason).toMatch(/not a supported image/i);
  });

  it('sums sizes and reorders items', () => {
    expect(totalBytes([file('a', '', LARGE_INPUT_BYTES), file('b', '', 1)])).toBe(
      LARGE_INPUT_BYTES + 1,
    );
    expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    const items = ['a', 'b'];
    expect(moveItem(items, 0, -1)).toBe(items);
    expect(moveItem(items, 1, 1)).toBe(items);
  });
});

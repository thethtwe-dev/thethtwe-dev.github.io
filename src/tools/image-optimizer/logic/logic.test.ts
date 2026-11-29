import { describe, expect, it } from 'vitest';

import { createLimiter } from './limit';
import { baseName, computeSavings, outputFileName, sanitizeFileName } from './output';
import { canvasFits, computeTargetSize, parseDimension, type ResizeOptions } from './resize';
import { isAcceptedImage, MAX_FILE_BYTES, MAX_FILES, validateImageFiles } from './validate';

const LOCKED: ResizeOptions = {
  maxWidth: null,
  maxHeight: null,
  keepAspectRatio: true,
  doNotUpscale: true,
};
const photo = { width: 4000, height: 3000 };

describe('computeTargetSize', () => {
  it('keeps the original size without bounds', () => {
    expect(computeTargetSize(photo, LOCKED)).toEqual(photo);
  });

  it('scales uniformly to fit the bounds when the aspect ratio is locked', () => {
    expect(computeTargetSize(photo, { ...LOCKED, maxWidth: 1920 })).toEqual({
      width: 1920,
      height: 1440,
    });
    expect(computeTargetSize(photo, { ...LOCKED, maxHeight: 1000 })).toEqual({
      width: 1333,
      height: 1000,
    });
    expect(computeTargetSize(photo, { ...LOCKED, maxWidth: 1000, maxHeight: 1000 })).toEqual({
      width: 1000,
      height: 750,
    });
  });

  it('does not upscale by default, but can', () => {
    const small = { width: 800, height: 600 };
    expect(computeTargetSize(small, { ...LOCKED, maxWidth: 1600 })).toEqual(small);
    expect(computeTargetSize(small, { ...LOCKED, maxWidth: 1600, doNotUpscale: false })).toEqual({
      width: 1600,
      height: 1200,
    });
  });

  it('applies bounds independently when the aspect ratio is unlocked', () => {
    const free = { ...LOCKED, keepAspectRatio: false };
    expect(computeTargetSize(photo, { ...free, maxWidth: 1000, maxHeight: 1000 })).toEqual({
      width: 1000,
      height: 1000,
    });
    expect(computeTargetSize(photo, { ...free, maxWidth: 1000 })).toEqual({
      width: 1000,
      height: 3000,
    });
    expect(
      computeTargetSize({ width: 500, height: 500 }, { ...free, maxWidth: 1000, maxHeight: 200 }),
    ).toEqual({ width: 500, height: 200 });
  });

  it('never returns less than 1×1', () => {
    expect(computeTargetSize({ width: 10_000, height: 10 }, { ...LOCKED, maxWidth: 100 })).toEqual({
      width: 100,
      height: 1,
    });
  });
});

describe('canvasFits', () => {
  it('enforces per-side and total pixel limits', () => {
    expect(canvasFits({ width: 16_384, height: 16_384 })).toBe(true);
    expect(canvasFits({ width: 32_768, height: 10 })).toBe(false);
    expect(canvasFits({ width: 20_000, height: 20_000 })).toBe(false);
  });
});

describe('parseDimension', () => {
  it('accepts blanks and whole pixel counts', () => {
    expect(parseDimension('  ')).toEqual({ value: null, error: null });
    expect(parseDimension('1920')).toEqual({ value: 1920, error: null });
  });

  it('rejects junk and out-of-range values', () => {
    expect(parseDimension('12.5').error).toMatch(/whole number/);
    expect(parseDimension('0').error).toMatch(/1–16,384/);
    expect(parseDimension('99999').error).toMatch(/1–16,384/);
  });
});

describe('output naming and savings', () => {
  it('builds clean output file names', () => {
    expect(outputFileName('photo.jpg', 'webp')).toBe('photo-optimized.webp');
    expect(outputFileName('holiday photo.HEIC.png', 'jpeg')).toBe(
      'holiday photo.HEIC-optimized.jpg',
    );
    expect(outputFileName('no-extension', 'png')).toBe('no-extension-optimized.png');
    expect(outputFileName('a/b\\c:d*?.png', 'webp')).toBe('a-b-c-d---optimized.webp');
    expect(outputFileName('.png', 'webp')).toBe('png-optimized.webp');
    expect(outputFileName('...', 'webp')).toBe('image-optimized.webp');
    expect(baseName('.env')).toBe('.env');
    expect(sanitizeFileName('  ', 'fallback')).toBe('fallback');
    expect(sanitizeFileName('tab\there\u0000.', 'x')).toBe('tab-here-');
  });

  it('computes savings and flags larger outputs', () => {
    expect(computeSavings(1000, 250)).toEqual({ percent: 75, larger: false, bytes: 750 });
    expect(computeSavings(1000, 1123)).toEqual({ percent: -12.3, larger: true, bytes: -123 });
    expect(computeSavings(0, 10).larger).toBe(true);
  });
});

describe('validateImageFiles', () => {
  const file = (name: string, type: string, size = 1000) => ({ name, type, size });

  it('accepts supported image types (falling back to the extension when the type is empty)', () => {
    expect(isAcceptedImage(file('a.jpg', 'image/jpeg'))).toBe(true);
    expect(isAcceptedImage(file('a.avif', ''))).toBe(true);
    expect(isAcceptedImage(file('a.svg', 'image/svg+xml'))).toBe(false);
    expect(isAcceptedImage(file('a.txt', ''))).toBe(false);
  });

  it('rejects unsupported, oversized and over-limit files with reasons', () => {
    const result = validateImageFiles(
      [
        file('ok.png', 'image/png'),
        file('doc.pdf', 'application/pdf'),
        file('huge.jpg', 'image/jpeg', MAX_FILE_BYTES + 1),
      ],
      0,
    );
    expect(result.accepted.map((item) => item.name)).toEqual(['ok.png']);
    expect(result.rejected.map((item) => item.name)).toEqual(['doc.pdf', 'huge.jpg']);
    expect(result.rejected[1]?.reason).toMatch(/50 MiB/);

    const full = validateImageFiles(
      [file('a.png', 'image/png'), file('b.png', 'image/png')],
      MAX_FILES - 1,
    );
    expect(full.accepted).toHaveLength(1);
    expect(full.rejected[0]?.reason).toMatch(/limit of 20/);
  });
});

describe('createLimiter', () => {
  it('runs at most N tasks at once, in order', async () => {
    const run = createLimiter(2);
    let active = 0;
    let peak = 0;
    const order: number[] = [];
    const task = (id: number) => async () => {
      active += 1;
      peak = Math.max(peak, active);
      order.push(id);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return id;
    };
    const results = await Promise.all([1, 2, 3, 4, 5].map((id) => run(task(id))));
    expect(results).toEqual([1, 2, 3, 4, 5]);
    expect(order).toEqual([1, 2, 3, 4, 5]);
    expect(peak).toBe(2);
  });

  it('keeps going after a task fails', async () => {
    const run = createLimiter(1);
    await expect(run(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    await expect(run(() => Promise.resolve('next'))).resolves.toBe('next');
  });
});

import { degrees, PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';

import { countPages, imagesToPdf, mergePdfs, rebuildPdf } from './engine';
import { containsAscii, ROTATED_JPEG, TINY_PNG } from './logic/fixtures';
import { stripJpegMetadata } from './logic/jpeg';
import { PAGE_SIZES } from './logic/layout';

/** A PDF whose pages are squares of the given sizes, so page order is visible in the output. */
async function makePdf(sizes: number[], rotation = 0): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  for (const size of sizes) {
    const page = document.addPage([size, size]);
    if (rotation !== 0) page.setRotation(degrees(rotation));
  }
  return document.save();
}

async function describePdf(bytes: Uint8Array) {
  const document = await PDFDocument.load(bytes);
  return document.getPages().map((page) => ({
    size: page.getWidth(),
    rotation: page.getRotation().angle,
  }));
}

/**
 * ASCII → bytes in this realm. (jsdom's TextEncoder returns a Uint8Array from another realm,
 * which pdf-lib's `instanceof Uint8Array` input check rejects; browsers don't have this issue.)
 */
const ascii = (text: string) => Uint8Array.from(text, (character) => character.charCodeAt(0));

/** Minimal PDF whose trailer references an encryption dictionary. */
const ENCRYPTED_PDF = ascii(
  [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >> endobj',
    '4 0 obj << /Filter /Standard /V 1 /R 2 /O (owner) /U (user) /P -4 >> endobj',
    'trailer << /Root 1 0 R /Size 5 /Encrypt 4 0 R >>',
    '%%EOF',
  ].join('\n'),
);

describe('pdf engine', () => {
  it('counts pages and explains unreadable or encrypted files', async () => {
    expect(await countPages({ name: 'a.pdf', bytes: await makePdf([100, 200, 300]) })).toBe(3);
    await expect(countPages({ name: 'notes.pdf', bytes: ascii('hello') })).rejects.toThrow(
      '“notes.pdf” could not be read. It may be damaged or not a real PDF.',
    );
    await expect(countPages({ name: 'locked.pdf', bytes: ENCRYPTED_PDF })).rejects.toThrow(
      /“locked\.pdf” is password-protected/,
    );
  });

  it('merges documents in order', async () => {
    const output = await mergePdfs([
      { name: 'a.pdf', bytes: await makePdf([100, 200, 300]) },
      { name: 'b.pdf', bytes: await makePdf([400, 500]) },
    ]);
    expect(output.pageCount).toBe(5);
    expect((await describePdf(output.bytes)).map((page) => page.size)).toEqual([
      100, 200, 300, 400, 500,
    ]);
  });

  it('extracts, removes and rotates pages (rotation adds to the existing angle)', async () => {
    const source = { name: 'a.pdf', bytes: await makePdf([100, 200, 300, 400]) };
    const extracted = await rebuildPdf(source, [0, 2], 90);
    expect(await describePdf(extracted.bytes)).toEqual([
      { size: 100, rotation: 90 },
      { size: 300, rotation: 90 },
    ]);

    const rotated = { name: 'r.pdf', bytes: await makePdf([100], 90) };
    expect(await describePdf((await rebuildPdf(rotated, [0], 270)).bytes)).toEqual([
      { size: 100, rotation: 0 },
    ]);

    await expect(rebuildPdf(source, [], 0)).rejects.toThrow(/no pages/);
  });

  it('builds a PDF from images with the requested page layout', async () => {
    const jpeg = stripJpegMetadata(ROTATED_JPEG);
    if (!jpeg) throw new Error('fixture is not a JPEG');
    const output = await imagesToPdf(
      [
        { name: 'photo.jpg', kind: 'jpg', bytes: jpeg },
        { name: 'icon.png', kind: 'png', bytes: TINY_PNG },
      ],
      { pageSize: 'a4', orientation: 'portrait', margin: 'none' },
    );
    expect(output.pageCount).toBe(2);
    const document = await PDFDocument.load(output.bytes);
    for (const page of document.getPages()) {
      expect(page.getWidth()).toBeCloseTo(PAGE_SIZES.a4.width);
      expect(page.getHeight()).toBeCloseTo(PAGE_SIZES.a4.height);
    }
    expect(containsAscii(output.bytes, 'LeakCam')).toBe(false);

    const fit = await imagesToPdf([{ name: 'icon.png', kind: 'png', bytes: TINY_PNG }], {
      pageSize: 'fit',
      orientation: 'auto',
      margin: 'none',
    });
    const [page] = (await PDFDocument.load(fit.bytes)).getPages();
    expect(page?.getWidth()).toBeCloseTo(3 * 0.75);
    expect(page?.getHeight()).toBeCloseTo(2 * 0.75);
  });

  it('reports images it cannot embed', async () => {
    await expect(
      imagesToPdf([{ name: 'broken.png', kind: 'png', bytes: ascii('nope') }], {
        pageSize: 'fit',
        orientation: 'auto',
        margin: 'none',
      }),
    ).rejects.toThrow('“broken.png” could not be added. The image may be damaged.');
  });

  it('adds no document metadata', async () => {
    const output = await mergePdfs([{ name: 'a.pdf', bytes: await makePdf([100]) }]);
    expect(containsAscii(output.bytes, '/Producer')).toBe(false);
    expect(containsAscii(output.bytes, 'pdf-lib')).toBe(false);
  });
});

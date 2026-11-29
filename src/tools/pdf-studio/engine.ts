import { degrees, PDFDocument } from 'pdf-lib';

import { layoutImagePage, type PageOptions } from './logic/layout';

/**
 * All pdf-lib work lives here. The UI loads this module with a dynamic `import()` (see
 * `loadEngine.ts`), so pdf-lib is a separate chunk that only PDF Studio ever requests.
 * Outputs are new documents built from copied pages, with no document metadata added.
 */

export interface PdfSource {
  name: string;
  bytes: Uint8Array;
}

export interface PdfOutput {
  bytes: Uint8Array<ArrayBuffer>;
  pageCount: number;
}

/** An image ready to embed: JPEG bytes as-is, or PNG (pdf-lib re-encodes the pixels). */
export interface EmbeddableImage {
  name: string;
  kind: 'jpg' | 'png';
  bytes: Uint8Array;
}

export type Rotation = 0 | 90 | 180 | 270;

async function open({ name, bytes }: PdfSource): Promise<PDFDocument> {
  let document: PDFDocument;
  try {
    // Load even if encrypted, then refuse via `isEncrypted`: pdf-lib's ES5 build breaks
    // `instanceof` on its error classes, so its EncryptedPDFError can't be detected reliably.
    document = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  } catch {
    throw new Error(`“${name}” could not be read. It may be damaged or not a real PDF.`);
  }
  if (document.isEncrypted) {
    throw new Error(
      `“${name}” is password-protected or encrypted. Remove the protection in a PDF reader first.`,
    );
  }
  if (document.getPageCount() === 0) throw new Error(`“${name}” has no pages.`);
  return document;
}

function create(): Promise<PDFDocument> {
  return PDFDocument.create({ updateMetadata: false });
}

async function finish(document: PDFDocument): Promise<PdfOutput> {
  const saved = await document.save();
  // pdf-lib's buffer is a plain ArrayBuffer; copy only if a platform ever hands back another kind.
  const bytes =
    saved.buffer instanceof ArrayBuffer
      ? new Uint8Array(saved.buffer, saved.byteOffset, saved.byteLength)
      : new Uint8Array(saved);
  return { bytes, pageCount: document.getPageCount() };
}

export async function countPages(source: PdfSource): Promise<number> {
  return (await open(source)).getPageCount();
}

export async function mergePdfs(sources: readonly PdfSource[]): Promise<PdfOutput> {
  const output = await create();
  for (const source of sources) {
    const document = await open(source);
    const pages = await output.copyPages(document, document.getPageIndices());
    for (const page of pages) output.addPage(page);
  }
  return finish(output);
}

/** New PDF with the pages at `keep` (0-based, in order), each rotated a further `rotation`° clockwise. */
export async function rebuildPdf(
  source: PdfSource,
  keep: readonly number[],
  rotation: Rotation,
): Promise<PdfOutput> {
  if (keep.length === 0) throw new Error('The output would have no pages.');
  const document = await open(source);
  const output = await create();
  const pages = await output.copyPages(document, [...keep]);
  for (const page of pages) {
    if (rotation !== 0) page.setRotation(degrees((page.getRotation().angle + rotation) % 360));
    output.addPage(page);
  }
  return finish(output);
}

export async function imagesToPdf(
  images: readonly EmbeddableImage[],
  options: PageOptions,
): Promise<PdfOutput> {
  if (images.length === 0) throw new Error('Add at least one image.');
  const output = await create();
  for (const image of images) {
    let embedded;
    try {
      embedded =
        image.kind === 'jpg'
          ? await output.embedJpg(image.bytes)
          : await output.embedPng(image.bytes);
    } catch {
      throw new Error(`“${image.name}” could not be added. The image may be damaged.`);
    }
    const layout = layoutImagePage({ width: embedded.width, height: embedded.height }, options);
    const page = output.addPage([layout.page.width, layout.page.height]);
    page.drawImage(embedded, layout.image);
  }
  return finish(output);
}

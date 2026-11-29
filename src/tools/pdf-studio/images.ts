import type { EmbeddableImage } from './engine';
import { readJpegOrientation, stripJpegMetadata } from './logic/jpeg';

/**
 * Browser-only preparation of images for pdf-lib, which can embed only JPEG and PNG:
 * - upright JPEGs are embedded as-is (no quality loss) after stripping EXIF/GPS metadata;
 * - rotated JPEGs (EXIF orientation 2–8) are redrawn upright, because PDF ignores EXIF;
 * - PNGs are embedded directly (pdf-lib decodes the pixels, dropping metadata chunks);
 * - WebP, GIF, AVIF and BMP are decoded and re-encoded: PNG if they have transparency,
 *   otherwise high-quality JPEG (much smaller for photos).
 */

const JPEG_QUALITY = 0.92;

function hasTransparency(
  context: OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const { data } = context.getImageData(0, 0, width, height);
  for (let i = 3; i < data.length; i += 4) {
    if ((data[i] ?? 255) < 255) return true;
  }
  return false;
}

async function redraw(file: Blob, name: string, preferJpeg: boolean): Promise<EmbeddableImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`“${name}” could not be read. It may be damaged or in an unsupported format.`);
  }
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error(`“${name}” is too large to convert in this browser.`);
    context.drawImage(bitmap, 0, 0);
    const asJpeg = preferJpeg || !hasTransparency(context, bitmap.width, bitmap.height);
    const blob = await canvas.convertToBlob(
      asJpeg ? { type: 'image/jpeg', quality: JPEG_QUALITY } : { type: 'image/png' },
    );
    return { name, kind: asJpeg ? 'jpg' : 'png', bytes: new Uint8Array(await blob.arrayBuffer()) };
  } finally {
    bitmap.close();
  }
}

export async function prepareImage(file: File): Promise<EmbeddableImage> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    if (readJpegOrientation(bytes) === 1) {
      const stripped = stripJpegMetadata(bytes);
      if (stripped) return { name: file.name, kind: 'jpg', bytes: stripped };
    }
    return redraw(file, file.name, true);
  }
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { name: file.name, kind: 'png', bytes };
  }
  return redraw(file, file.name, false);
}

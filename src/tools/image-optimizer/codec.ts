import {
  BACKGROUND_COLORS,
  FORMAT_INFO,
  type OptimizeSettings,
  type OutputFormat,
} from './logic/output';
import { canvasFits, computeTargetSize, type Size } from './logic/resize';

/**
 * Browser-only image pipeline: decode → draw onto a canvas at the target size → encode.
 * Re-encoding from pixels writes no EXIF/XMP/GPS metadata, and decoding honours the EXIF
 * orientation so photos stay upright after the metadata is gone.
 */

export interface OptimizedImage {
  blob: Blob;
  /** The format actually produced (may differ from the request if the browser can't encode it). */
  format: OutputFormat;
  fellBack: boolean;
  size: Size;
  source: Size;
}

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

const DECODE_ERROR =
  'This image could not be read. It may be corrupted or in a format your browser cannot decode.';

async function decodeWithElement(file: Blob): Promise<Decoded> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => undefined,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function decode(file: Blob): Promise<Decoded> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      close: () => {
        bitmap.close();
      },
    };
  } catch {
    try {
      return await decodeWithElement(file);
    } catch {
      throw new Error(DECODE_ERROR);
    }
  }
}

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;

function createCanvas({ width, height }: Size): AnyCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function canvasToBlob(canvas: AnyCanvas, type: string, quality: number | undefined): Promise<Blob> {
  if ('convertToBlob' in canvas) return canvas.convertToBlob({ type, quality });
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('The browser could not encode this image.'));
      },
      type,
      quality,
    );
  });
}

function formatFromMime(mime: string): OutputFormat | null {
  for (const [format, info] of Object.entries(FORMAT_INFO) as [
    OutputFormat,
    (typeof FORMAT_INFO)[OutputFormat],
  ][]) {
    if (info.mime === mime) return format;
  }
  return null;
}

export async function optimizeImage(
  file: Blob,
  settings: OptimizeSettings,
  signal: AbortSignal,
): Promise<OptimizedImage> {
  const decoded = await decode(file);
  try {
    signal.throwIfAborted();
    const source = { width: decoded.width, height: decoded.height };
    const size = computeTargetSize(source, settings);
    if (!canvasFits(size)) {
      throw new Error(
        `The output would be ${size.width.toLocaleString('en-US')} × ${size.height.toLocaleString('en-US')} px, which is too large for a browser canvas. Set a smaller max width or height.`,
      );
    }

    const canvas = createCanvas(size);
    const { format } = settings;
    const context = canvas.getContext('2d', { alpha: format !== 'jpeg' });
    if (!context) {
      throw new Error(
        'Your browser could not allocate a canvas this large. Try a smaller max width.',
      );
    }
    if (format === 'jpeg') {
      // JPEG has no alpha channel: flatten transparent pixels onto the chosen background.
      context.fillStyle = BACKGROUND_COLORS[settings.background];
      context.fillRect(0, 0, size.width, size.height);
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(decoded.source, 0, 0, size.width, size.height);

    const info = FORMAT_INFO[format];
    const blob = await canvasToBlob(
      canvas,
      info.mime,
      info.lossy ? settings.quality / 100 : undefined,
    );
    signal.throwIfAborted();
    if (blob.size === 0) throw new Error('The browser produced an empty image.');

    // Browsers that cannot encode a type (e.g. WebP in older Safari) silently return PNG.
    const produced = formatFromMime(blob.type) ?? format;
    return { blob, format: produced, fellBack: produced !== format, size, source };
  } finally {
    decoded.close();
  }
}

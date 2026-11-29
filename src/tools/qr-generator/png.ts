import { pngLayout } from './logic/render';
import type { QrCode } from './logic/qr';

export interface PngOptions {
  margin: number;
  foreground: string;
  background: string;
  sizePx: number;
}

/** Draw the code onto an offscreen canvas with whole-pixel modules (crisp edges). */
export function renderQrCanvas(qr: QrCode, options: PngOptions): HTMLCanvasElement {
  const { canvasPx, modulePx, offsetPx } = pngLayout(qr.size, options.margin, options.sizePx);
  const canvas = document.createElement('canvas');
  canvas.width = canvasPx;
  canvas.height = canvasPx;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D rendering is not available in this browser.');
  context.imageSmoothingEnabled = false;
  context.fillStyle = options.background;
  context.fillRect(0, 0, canvasPx, canvasPx);
  context.fillStyle = options.foreground;
  qr.modules.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark)
        context.fillRect(offsetPx + x * modulePx, offsetPx + y * modulePx, modulePx, modulePx);
    });
  });
  return canvas;
}

export function renderQrPng(qr: QrCode, options: PngOptions): Promise<Blob> {
  const canvas = renderQrCanvas(qr, options);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG encoding failed.'));
    }, 'image/png');
  });
}

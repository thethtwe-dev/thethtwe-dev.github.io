import type { QrCode } from './qr';

/**
 * SVG path for the dark modules, offset by the quiet zone. Horizontal runs are merged into
 * single rectangles to keep the path compact.
 */
export function modulesToPath(qr: QrCode, margin: number): string {
  const commands: string[] = [];
  qr.modules.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x += 1;
        continue;
      }
      const start = x;
      while (x < row.length && row[x]) x += 1;
      const run = x - start;
      commands.push(`M${start + margin} ${y + margin}h${run}v1h-${run}z`);
    }
  });
  return commands.join('');
}

export interface SvgOptions {
  margin: number;
  /** `#rrggbb` (validated by the caller). */
  foreground: string;
  background: string;
}

/** Standalone SVG document — attributes only, no inline `style`. */
export function renderSvg(qr: QrCode, { margin, foreground, background }: SvgOptions): string {
  const total = qr.size + margin * 2;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${total * 10}" height="${total * 10}" shape-rendering="crispEdges">`,
    `<rect width="${total}" height="${total}" fill="${background}"/>`,
    `<path fill="${foreground}" d="${modulesToPath(qr, margin)}"/>`,
    '</svg>',
  ].join('');
}

export interface PngLayout {
  /** Final canvas width/height in pixels. */
  canvasPx: number;
  /** Whole pixels per module (never fractional, so edges stay crisp). */
  modulePx: number;
  /** Pixel offset of the first module (quiet zone, centred). */
  offsetPx: number;
}

/**
 * Fit the code into `targetPx` with integer module sizes. Leftover pixels widen the quiet zone
 * evenly, so it is always at least `margin` modules. Tiny targets grow to 1 px per module.
 */
export function pngLayout(qrSize: number, margin: number, targetPx: number): PngLayout {
  const totalModules = qrSize + margin * 2;
  const modulePx = Math.max(1, Math.floor(targetPx / totalModules));
  const canvasPx = Math.max(targetPx, totalModules * modulePx);
  return { canvasPx, modulePx, offsetPx: Math.floor((canvasPx - qrSize * modulePx) / 2) };
}

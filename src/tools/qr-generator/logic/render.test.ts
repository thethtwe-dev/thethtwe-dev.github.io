import { describe, expect, it } from 'vitest';

import type { QrCode } from './qr';
import { createQrCode } from './qr';
import { modulesToPath, pngLayout, renderSvg } from './render';

const tiny: QrCode = {
  version: 1,
  size: 3,
  modules: [
    [true, true, false],
    [false, false, false],
    [true, false, true],
  ],
};

describe('modulesToPath', () => {
  it('merges horizontal runs and applies the quiet-zone offset', () => {
    expect(modulesToPath(tiny, 0)).toBe('M0 0h2v1h-2zM0 2h1v1h-1zM2 2h1v1h-1z');
    expect(modulesToPath(tiny, 4)).toBe('M4 4h2v1h-2zM4 6h1v1h-1zM6 6h1v1h-1z');
  });
});

describe('renderSvg', () => {
  it('renders a standalone SVG sized to the code plus quiet zone, without inline styles', () => {
    const svg = renderSvg(tiny, { margin: 2, foreground: '#000000', background: '#ffffff' });
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 7 7"/);
    expect(svg).toContain('<rect width="7" height="7" fill="#ffffff"/>');
    expect(svg).toContain('<path fill="#000000" d="M2 2h2v1h-2z');
    expect(svg).not.toMatch(/style=/);
  });

  it('draws exactly the dark modules of a real code', () => {
    const result = createQrCode('hello', 'M');
    if (!result.ok) throw new Error('encode failed');
    const path = modulesToPath(result.qr, 0);
    const area = [...path.matchAll(/h(\d+)v1/g)].reduce((sum, match) => sum + Number(match[1]), 0);
    const dark = result.qr.modules.flat().filter(Boolean).length;
    expect(area).toBe(dark);
  });
});

describe('pngLayout', () => {
  it('uses whole-pixel modules and centres the code', () => {
    // 25 modules + 2×4 quiet zone = 33 → 15 px per module in 512 px.
    expect(pngLayout(25, 4, 512)).toEqual({ canvasPx: 512, modulePx: 15, offsetPx: 68 });
  });

  it('keeps at least the requested quiet zone', () => {
    for (const [size, margin, target] of [
      [21, 1, 256],
      [177, 4, 1024],
      [57, 8, 2048],
    ] as const) {
      const { modulePx, offsetPx, canvasPx } = pngLayout(size, margin, target);
      expect(offsetPx).toBeGreaterThanOrEqual(margin * modulePx);
      expect(canvasPx - offsetPx - size * modulePx).toBeGreaterThanOrEqual(margin * modulePx);
    }
  });

  it('grows tiny targets to one pixel per module', () => {
    expect(pngLayout(177, 4, 100)).toEqual({ canvasPx: 185, modulePx: 1, offsetPx: 4 });
  });
});

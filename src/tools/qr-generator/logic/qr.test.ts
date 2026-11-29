import { describe, expect, it } from 'vitest';

import { createQrCode, type QrCode } from './qr';

function qr(text: string, ecc: 'L' | 'M' | 'Q' | 'H' = 'M'): QrCode {
  const result = createQrCode(text, ecc);
  if (!result.ok) throw new Error(result.error);
  return result.qr;
}

/** The 7×7 finder pattern: dark ring, light ring, 3×3 dark centre. */
function hasFinderAt(code: QrCode, top: number, left: number): boolean {
  for (let y = 0; y < 7; y += 1) {
    for (let x = 0; x < 7; x += 1) {
      const ring = Math.max(Math.abs(y - 3), Math.abs(x - 3));
      const expected = ring !== 2;
      if (code.modules[top + y]?.[left + x] !== expected) return false;
    }
  }
  return true;
}

describe('createQrCode', () => {
  it('produces a square matrix of 17 + 4·version modules with three finder patterns', () => {
    const code = qr('https://thethtwe-dev.github.io');
    expect(code.size).toBe(17 + 4 * code.version);
    expect(code.modules).toHaveLength(code.size);
    for (const row of code.modules) expect(row).toHaveLength(code.size);
    expect(hasFinderAt(code, 0, 0)).toBe(true);
    expect(hasFinderAt(code, 0, code.size - 7)).toBe(true);
    expect(hasFinderAt(code, code.size - 7, 0)).toBe(true);
  });

  it('needs the same or a larger version as error correction increases', () => {
    const text = 'WIFI:T:WPA;S:Home Network;P:correct horse battery staple;;';
    const versions = (['L', 'M', 'Q', 'H'] as const).map((ecc) => qr(text, ecc).version);
    expect([...versions].sort((a, b) => a - b)).toEqual(versions);
    expect(versions[3]).toBeGreaterThan(versions[0] ?? 0);
  });

  it('encodes UTF-8 text, emoji and numeric-only content', () => {
    expect(qr('Zoë 世界 🔐').version).toBeGreaterThanOrEqual(1);
    // Numeric mode packs digits densely: 40 digits still fit version 2 at M.
    expect(qr('1'.repeat(40)).version).toBeLessThanOrEqual(2);
  });

  it('survives lone surrogates by falling back to UTF-8 bytes', () => {
    expect(createQrCode('a\ud800b', 'M').ok).toBe(true);
  });

  it('reports data that does not fit', () => {
    const result = createQrCode('x'.repeat(3000), 'H');
    expect(result).toMatchObject({ ok: false });
    expect(!result.ok && result.error).toMatch(/Too much data/);
  });
});

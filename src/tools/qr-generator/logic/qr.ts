import { encode } from 'uqr';

export type EccLevel = 'L' | 'M' | 'Q' | 'H';

export interface QrCode {
  version: number;
  /** Modules per side (without quiet zone): 17 + 4 × version. */
  size: number;
  /** `modules[y][x]` is true for a dark module. */
  modules: readonly (readonly boolean[])[];
}

export type QrResult = { ok: true; qr: QrCode } | { ok: false; error: string };

/**
 * Encode text as an ISO/IEC 18004 QR code (via `uqr`: numeric/alphanumeric/byte segments,
 * UTF-8 for byte mode). The quiet zone is added at render time.
 */
export function createQrCode(text: string, ecc: EccLevel): QrResult {
  try {
    let result;
    try {
      result = encode(text, { ecc, border: 0 });
    } catch (error) {
      // uqr's UTF-8 path uses encodeURI, which rejects lone surrogates; encode the bytes
      // ourselves (TextEncoder substitutes U+FFFD) instead of failing.
      if (!(error instanceof URIError)) throw error;
      result = encode(Array.from(new TextEncoder().encode(text)), { ecc, border: 0 });
    }
    return { ok: true, qr: { version: result.version, size: result.size, modules: result.data } };
  } catch (error) {
    if (error instanceof RangeError) {
      return {
        ok: false,
        error:
          'Too much data for one QR code at this error-correction level. Shorten the content or choose a lower level.',
      };
    }
    throw error;
  }
}

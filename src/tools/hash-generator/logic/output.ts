import { toBase64, toBase64Url, toHex } from '@/utils/encoding';

export const OUTPUT_ENCODINGS = ['hex', 'hex-upper', 'base64', 'base64url'] as const;
export type OutputEncoding = (typeof OUTPUT_ENCODINGS)[number];

export const OUTPUT_ENCODING_LABELS: Readonly<Record<OutputEncoding, string>> = {
  hex: 'Hex (lower)',
  'hex-upper': 'Hex (UPPER)',
  base64: 'Base64',
  base64url: 'Base64URL',
};

export function encodeDigest(bytes: Uint8Array, encoding: OutputEncoding): string {
  switch (encoding) {
    case 'hex':
      return toHex(bytes);
    case 'hex-upper':
      return toHex(bytes, { uppercase: true });
    case 'base64':
      return toBase64(bytes);
    case 'base64url':
      return toBase64Url(bytes);
  }
}

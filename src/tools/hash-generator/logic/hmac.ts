import type { Bytes } from '@/utils/encoding';

export const HMAC_ALGORITHMS = ['HMAC-SHA256', 'HMAC-SHA384', 'HMAC-SHA512'] as const;
export type HmacAlgorithm = (typeof HMAC_ALGORITHMS)[number];

const HMAC_HASH: Readonly<Record<HmacAlgorithm, 'SHA-256' | 'SHA-384' | 'SHA-512'>> = {
  'HMAC-SHA256': 'SHA-256',
  'HMAC-SHA384': 'SHA-384',
  'HMAC-SHA512': 'SHA-512',
};

/**
 * HMAC (RFC 2104) via `crypto.subtle.sign`.
 * @throws RangeError for an empty key (Web Crypto rejects zero-length HMAC keys).
 */
export async function computeHmac(
  algorithm: HmacAlgorithm,
  key: Bytes,
  message: Bytes,
): Promise<Bytes> {
  if (key.length === 0) throw new RangeError('HMAC key must not be empty.');
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: HMAC_HASH[algorithm] },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, message));
}

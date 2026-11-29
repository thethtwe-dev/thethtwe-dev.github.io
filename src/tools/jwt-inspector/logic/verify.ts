import { type Bytes, toBase64Url, utf8Encode } from '@/utils/encoding';

import type { DecodedJwt, JsonObject } from './decode';

export type HmacHash = 'SHA-256' | 'SHA-384' | 'SHA-512';

export const HMAC_ALGORITHMS = {
  HS256: 'SHA-256',
  HS384: 'SHA-384',
  HS512: 'SHA-512',
} as const satisfies Record<string, HmacHash>;

export type HmacAlg = keyof typeof HMAC_ALGORITHMS;

export type AlgClass =
  | { kind: 'hmac'; alg: HmacAlg; hash: HmacHash }
  | { kind: 'none' }
  | { kind: 'asymmetric'; alg: string; family: 'RSA' | 'RSA-PSS' | 'ECDSA' | 'EdDSA' }
  | { kind: 'unknown'; alg: string | null };

/**
 * Classify the header `alg`. Any casing of "none" counts as unsecured — attackers use
 * "None"/"NONE" to slip past naive checks.
 */
export function classifyAlg(alg: unknown): AlgClass {
  if (typeof alg !== 'string') return { kind: 'unknown', alg: null };
  if (alg.toLowerCase() === 'none') return { kind: 'none' };
  if (Object.hasOwn(HMAC_ALGORITHMS, alg)) {
    const hmacAlg = alg as HmacAlg;
    return { kind: 'hmac', alg: hmacAlg, hash: HMAC_ALGORITHMS[hmacAlg] };
  }
  if (/^RS(256|384|512)$/.test(alg)) return { kind: 'asymmetric', alg, family: 'RSA' };
  if (/^PS(256|384|512)$/.test(alg)) return { kind: 'asymmetric', alg, family: 'RSA-PSS' };
  if (/^ES(256|384|512|256K)$/.test(alg)) return { kind: 'asymmetric', alg, family: 'ECDSA' };
  if (alg === 'EdDSA' || alg === 'Ed25519' || alg === 'Ed448') {
    return { kind: 'asymmetric', alg, family: 'EdDSA' };
  }
  return { kind: 'unknown', alg };
}

async function importHmacKey(key: Bytes, hash: HmacHash, usage: 'sign' | 'verify') {
  if (key.length === 0) throw new RangeError('HMAC key must not be empty.');
  return crypto.subtle.importKey('raw', key, { name: 'HMAC', hash }, false, [usage]);
}

/**
 * Verify an HMAC-signed JWT with `crypto.subtle.verify` (constant-time comparison in the
 * browser's crypto implementation).
 */
export async function verifyHmacSignature(
  jwt: DecodedJwt,
  hash: HmacHash,
  key: Bytes,
): Promise<boolean> {
  const cryptoKey = await importHmacKey(key, hash, 'verify');
  return crypto.subtle.verify('HMAC', cryptoKey, jwt.signature, utf8Encode(jwt.signingInput));
}

/** Create a compact HMAC-signed JWT (used for the local sample and tests). */
export async function signHmacJwt(
  header: JsonObject,
  payload: JsonObject,
  hash: HmacHash,
  key: Bytes,
): Promise<string> {
  const signingInput = `${toBase64Url(utf8Encode(JSON.stringify(header)))}.${toBase64Url(
    utf8Encode(JSON.stringify(payload)),
  )}`;
  const cryptoKey = await importHmacKey(key, hash, 'sign');
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, utf8Encode(signingInput));
  return `${signingInput}.${toBase64Url(new Uint8Array(signature))}`;
}

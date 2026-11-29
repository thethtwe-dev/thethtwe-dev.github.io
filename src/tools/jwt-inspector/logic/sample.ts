import { type ByteFormat, fromBase64Url, toBase64Url } from '@/utils/encoding';

import { signHmacJwt } from './verify';

export interface SampleJwt {
  token: string;
  secret: string;
  secretFormat: ByteFormat;
}

/**
 * A fresh HS256 demo token signed locally with a random 256-bit secret (Web Crypto, no
 * network). Valid for one hour from `nowMs`.
 */
export async function createSampleJwt(nowMs: number = Date.now()): Promise<SampleJwt> {
  const issuedAt = Math.floor(nowMs / 1000);
  const secret = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const token = await signHmacJwt(
    { alg: 'HS256', typ: 'JWT' },
    {
      iss: 'https://thethtwe-dev.github.io',
      sub: 'user_8f3a2c',
      aud: 'jwt-inspector-demo',
      name: 'Demo User',
      roles: ['reader', 'editor'],
      iat: issuedAt,
      nbf: issuedAt,
      exp: issuedAt + 3600,
      jti: toBase64Url(crypto.getRandomValues(new Uint8Array(12))),
    },
    'SHA-256',
    fromBase64Url(secret),
  );
  return { token, secret, secretFormat: 'base64url' };
}

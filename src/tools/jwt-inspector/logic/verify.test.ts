import { describe, expect, it } from 'vitest';

import { fromBase64Url, toBase64Url, utf8Encode } from '@/utils/encoding';

import { decodeJwt, type DecodedJwt } from './decode';
import { classifyAlg, signHmacJwt, verifyHmacSignature } from './verify';

function decoded(token: string): DecodedJwt {
  const result = decodeJwt(token);
  if (!result.ok) throw new Error(`decode failed: ${result.error.code}`);
  return result.jwt;
}

// RFC 7515 Appendix A.1 (JWS using HMAC SHA-256).
const RFC7515_TOKEN =
  'eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const RFC7515_KEY =
  'AyM1SysPpbyDfgZld3umj1qzKObwVMkoqQ-EstJQLr_T-1qS0gZH75aKtMN3Yj0iPS4hcgUuTwjAzZr1Z9CAow';

// The well-known jwt.io example token and secret.
const JWT_IO =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

describe('classifyAlg', () => {
  it('maps HMAC algorithms to their hash', () => {
    expect(classifyAlg('HS256')).toEqual({ kind: 'hmac', alg: 'HS256', hash: 'SHA-256' });
    expect(classifyAlg('HS384')).toEqual({ kind: 'hmac', alg: 'HS384', hash: 'SHA-384' });
    expect(classifyAlg('HS512')).toEqual({ kind: 'hmac', alg: 'HS512', hash: 'SHA-512' });
  });

  it('treats any casing of none as unsecured', () => {
    for (const alg of ['none', 'None', 'NONE', 'nOnE'])
      expect(classifyAlg(alg)).toEqual({ kind: 'none' });
  });

  it('recognises asymmetric families', () => {
    expect(classifyAlg('RS256')).toMatchObject({ kind: 'asymmetric', family: 'RSA' });
    expect(classifyAlg('PS512')).toMatchObject({ kind: 'asymmetric', family: 'RSA-PSS' });
    expect(classifyAlg('ES256K')).toMatchObject({ kind: 'asymmetric', family: 'ECDSA' });
    expect(classifyAlg('EdDSA')).toMatchObject({ kind: 'asymmetric', family: 'EdDSA' });
  });

  it('reports missing or unknown algorithms', () => {
    expect(classifyAlg(undefined)).toEqual({ kind: 'unknown', alg: null });
    expect(classifyAlg('HS999')).toEqual({ kind: 'unknown', alg: 'HS999' });
    expect(classifyAlg('toString')).toEqual({ kind: 'unknown', alg: 'toString' });
  });
});

describe('verifyHmacSignature', () => {
  it('verifies the RFC 7515 A.1 test vector', async () => {
    await expect(
      verifyHmacSignature(decoded(RFC7515_TOKEN), 'SHA-256', fromBase64Url(RFC7515_KEY)),
    ).resolves.toBe(true);
  });

  it('verifies the jwt.io example with a UTF-8 secret', async () => {
    const jwt = decoded(JWT_IO);
    await expect(
      verifyHmacSignature(jwt, 'SHA-256', utf8Encode('your-256-bit-secret')),
    ).resolves.toBe(true);
    await expect(verifyHmacSignature(jwt, 'SHA-256', utf8Encode('wrong-secret'))).resolves.toBe(
      false,
    );
  });

  it('round-trips HS256/384/512 and rejects tampering', async () => {
    const key = crypto.getRandomValues(new Uint8Array(64));
    for (const hash of ['SHA-256', 'SHA-384', 'SHA-512'] as const) {
      const token = await signHmacJwt(
        { alg: 'HS', typ: 'JWT' },
        { sub: 'a', admin: false },
        hash,
        key,
      );
      await expect(verifyHmacSignature(decoded(token), hash, key)).resolves.toBe(true);

      const [header, , signature] = token.split('.');
      const forged = `${header ?? ''}.${toBase64Url(utf8Encode('{"sub":"a","admin":true}'))}.${signature ?? ''}`;
      await expect(verifyHmacSignature(decoded(forged), hash, key)).resolves.toBe(false);
    }
  });

  it('rejects an empty key', async () => {
    await expect(
      verifyHmacSignature(decoded(JWT_IO), 'SHA-256', new Uint8Array(0)),
    ).rejects.toThrow(RangeError);
  });
});

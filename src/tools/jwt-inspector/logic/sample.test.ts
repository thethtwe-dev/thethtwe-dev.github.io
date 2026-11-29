import { describe, expect, it } from 'vitest';

import { decodeBytes } from '@/utils/encoding';

import { evaluateValidity } from './claims';
import { decodeJwt } from './decode';
import { createSampleJwt } from './sample';
import { verifyHmacSignature } from './verify';

describe('createSampleJwt', () => {
  it('creates a valid, verifiable HS256 token with a random secret', async () => {
    const now = Date.UTC(2026, 10, 29);
    const sample = await createSampleJwt(now);
    const result = decodeJwt(sample.token);
    if (!result.ok) throw new Error('sample did not decode');

    expect(result.jwt.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(result.jwt.payload).toMatchObject({ iat: now / 1000, exp: now / 1000 + 3600 });
    expect(evaluateValidity(result.jwt.payload, now).status).toBe('valid');

    const key = decodeBytes(sample.secret, sample.secretFormat);
    expect(key).toHaveLength(32);
    await expect(verifyHmacSignature(result.jwt, 'SHA-256', key)).resolves.toBe(true);
  });

  it('uses a different secret every time', async () => {
    const [a, b] = await Promise.all([createSampleJwt(), createSampleJwt()]);
    expect(a.secret).not.toBe(b.secret);
  });
});

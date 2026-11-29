import { describe, expect, it } from 'vitest';

import { toBase64Url, utf8Encode } from '@/utils/encoding';

import { decodeJwt, describeJwtError, normalizeToken } from './decode';

const b64 = (value: unknown) => toBase64Url(utf8Encode(JSON.stringify(value)));
const JWT_IO =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

function expectError(input: string) {
  const result = decodeJwt(input);
  if (result.ok) throw new Error('expected a decode error');
  return result.error;
}

describe('decodeJwt', () => {
  it('decodes header, payload, signature and the signing input', () => {
    const result = decodeJwt(JWT_IO);
    if (!result.ok) throw new Error(describeJwtError(result.error));
    expect(result.jwt.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(result.jwt.payload).toEqual({ sub: '1234567890', name: 'John Doe', iat: 1516239022 });
    expect(result.jwt.signature).toHaveLength(32);
    expect(result.jwt.signingInput).toBe(JWT_IO.slice(0, JWT_IO.lastIndexOf('.')));
  });

  it('accepts a Bearer prefix and tokens wrapped across lines', () => {
    expect(normalizeToken(`  Bearer ${JWT_IO.slice(0, 40)}\n${JWT_IO.slice(40)}  `)).toBe(JWT_IO);
    expect(decodeJwt(`bearer ${JWT_IO}`).ok).toBe(true);
  });

  it('decodes UTF-8 claims', () => {
    const token = `${b64({ alg: 'HS256' })}.${b64({ name: 'Zoë 世界 🔐' })}.`;
    const result = decodeJwt(token);
    expect(result.ok && result.jwt.payload.name).toBe('Zoë 世界 🔐');
  });

  it('allows an empty signature (unsecured tokens)', () => {
    const result = decodeJwt(`${b64({ alg: 'none' })}.${b64({ sub: 'x' })}.`);
    expect(result.ok && result.jwt.signature).toHaveLength(0);
  });

  it('reports empty input without a message', () => {
    expect(expectError('   ')).toEqual({ code: 'empty' });
    expect(describeJwtError({ code: 'empty' })).toBe('');
  });

  it('reports the wrong number of segments', () => {
    expect(expectError('abc.def')).toEqual({ code: 'segments', count: 2 });
    expect(expectError('a.b.c.d')).toEqual({ code: 'segments', count: 4 });
    expect(describeJwtError({ code: 'segments', count: 2 })).toMatch(/3 dot-separated.*has 2/);
  });

  it('recognises an encrypted JWE', () => {
    expect(expectError('a.b.c.d.e')).toEqual({ code: 'jwe' });
    expect(describeJwtError({ code: 'jwe' })).toMatch(/encrypted JWE/);
  });

  it('reports invalid Base64URL per segment', () => {
    expect(expectError(`ey$$.${b64({})}.`)).toEqual({ code: 'base64', segment: 'header' });
    expect(expectError(`${b64({})}.a+b/.`)).toEqual({ code: 'base64', segment: 'payload' });
    expect(expectError(`${b64({})}.${b64({})}.sig!`)).toEqual({
      code: 'base64',
      segment: 'signature',
    });
  });

  it('reports invalid UTF-8 and invalid JSON', () => {
    expect(expectError(`${toBase64Url(new Uint8Array([0xc3, 0x28]))}.${b64({})}.`)).toEqual({
      code: 'utf8',
      segment: 'header',
    });
    const error = expectError(`${b64({})}.${toBase64Url(utf8Encode('{"sub":'))}.`);
    expect(error).toMatchObject({ code: 'json', segment: 'payload' });
    expect(describeJwtError(error)).toMatch(/^The payload is not valid JSON: /);
  });

  it('requires JSON objects', () => {
    expect(expectError(`${b64([1, 2])}.${b64({})}.`)).toEqual({
      code: 'not-object',
      segment: 'header',
    });
    expect(expectError(`${b64({})}.${b64('text')}.`)).toEqual({
      code: 'not-object',
      segment: 'payload',
    });
  });
});

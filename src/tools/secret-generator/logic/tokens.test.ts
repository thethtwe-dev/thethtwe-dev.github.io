import { describe, expect, it } from 'vitest';

import {
  DEFAULT_TOKEN_OPTIONS,
  generateToken,
  generateTokens,
  NANOID_ALPHABET,
  nanoid,
  TOKEN_ENV_DEFAULTS,
  TOKEN_PRESETS,
  tokenEntropyBits,
  type TokenOptions,
} from './tokens';

const options = (overrides: Partial<TokenOptions>): TokenOptions => ({
  ...DEFAULT_TOKEN_OPTIONS,
  ...overrides,
});

describe('generateToken', () => {
  it('JWT secret: 256/512-bit, Base64URL or hex', () => {
    expect(generateToken(options({ preset: 'jwt-secret' }))).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateToken(options({ preset: 'jwt-secret', jwtBits: 512 }))).toMatch(
      /^[A-Za-z0-9_-]{86}$/,
    );
    expect(generateToken(options({ preset: 'jwt-secret', jwtEncoding: 'hex' }))).toMatch(
      /^[0-9a-f]{64}$/,
    );
    expect(
      generateToken(options({ preset: 'jwt-secret', jwtBits: 512, jwtEncoding: 'hex' })),
    ).toMatch(/^[0-9a-f]{128}$/);
  });

  it('UUID v4 and v7 presets', () => {
    expect(generateToken(options({ preset: 'uuid-v4' }))).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(generateToken(options({ preset: 'uuid-v7' }))).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('UUID v7 batches come out in order', () => {
    const ids = generateTokens(options({ preset: 'uuid-v7' }), 20);
    expect([...ids].sort()).toEqual(ids);
  });

  it('NanoID: URL-safe alphabet, configurable length', () => {
    expect(NANOID_ALPHABET).toHaveLength(64);
    expect(new Set(NANOID_ALPHABET).size).toBe(64);
    expect(nanoid()).toMatch(/^[A-Za-z0-9_-]{21}$/);
    for (const length of [12, 32, 64]) {
      expect(generateToken(options({ preset: 'nanoid', nanoidLength: length }))).toMatch(
        new RegExp(`^[A-Za-z0-9_-]{${length}}$`),
      );
    }
  });

  it('webhook secret: whsec_ + 32 bytes Base64URL', () => {
    expect(generateToken(options({ preset: 'webhook-secret' }))).toMatch(
      /^whsec_[A-Za-z0-9_-]{43}$/,
    );
  });

  it('hex secret: 16 / 32 / 64 bytes lowercase hex', () => {
    for (const hexBytes of [16, 32, 64] as const) {
      expect(generateToken(options({ preset: 'hex-secret', hexBytes }))).toMatch(
        new RegExp(`^[0-9a-f]{${hexBytes * 2}}$`),
      );
    }
  });

  it('every preset produces distinct values in bulk', () => {
    for (const preset of TOKEN_PRESETS) {
      const values = generateTokens(options({ preset }), 20);
      expect(new Set(values).size).toBe(20);
    }
  });
});

describe('tokenEntropyBits', () => {
  it('counts only random bits', () => {
    expect(tokenEntropyBits(options({ preset: 'jwt-secret', jwtBits: 512 }))).toBe(512);
    expect(tokenEntropyBits(options({ preset: 'uuid-v4' }))).toBe(122);
    expect(tokenEntropyBits(options({ preset: 'uuid-v7' }))).toBe(74);
    expect(tokenEntropyBits(options({ preset: 'nanoid', nanoidLength: 21 }))).toBe(126);
    expect(tokenEntropyBits(options({ preset: 'webhook-secret' }))).toBe(256);
    expect(tokenEntropyBits(options({ preset: 'hex-secret', hexBytes: 64 }))).toBe(512);
  });
});

describe('TOKEN_ENV_DEFAULTS', () => {
  it('offers .env names for secrets only', () => {
    expect(TOKEN_ENV_DEFAULTS['jwt-secret']).toBe('JWT_SECRET');
    expect(TOKEN_ENV_DEFAULTS['webhook-secret']).toBe('WEBHOOK_SECRET');
    expect(TOKEN_ENV_DEFAULTS['uuid-v4']).toBeNull();
  });
});

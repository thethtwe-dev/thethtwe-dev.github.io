import { describe, expect, it } from 'vitest';

import {
  API_KEY_BYTE_OPTIONS,
  API_KEY_PREFIX_PRESETS,
  apiKeyEntropyBits,
  apiKeyLength,
  generateApiKey,
  generateApiKeyBodies,
  validateApiKeyPrefix,
} from './apiKey';
import { encodedLength, type SecretEncoding } from './encoding';
import { toEnvLines, validateEnvVarName } from './env';

const ENCODING_PATTERNS: Record<SecretEncoding, RegExp> = {
  base62: /^[0-9A-Za-z]+$/,
  base64url: /^[A-Za-z0-9_-]+$/,
  hex: /^[0-9a-f]+$/,
};

describe('generateApiKey', () => {
  it.each(API_KEY_PREFIX_PRESETS)('keeps the %s prefix', (prefix) => {
    const key = generateApiKey({ prefix, encoding: 'base62', bytes: 32 });
    expect(key.startsWith(prefix)).toBe(true);
    expect(key).toHaveLength(prefix.length + 43);
  });

  it('works without a prefix', () => {
    expect(generateApiKey({ prefix: '', encoding: 'hex', bytes: 16 })).toMatch(/^[0-9a-f]{32}$/);
  });

  for (const encoding of ['base62', 'base64url', 'hex'] as const) {
    it.each(API_KEY_BYTE_OPTIONS)(
      `${encoding}: %i bytes → expected length and alphabet`,
      (bytes) => {
        const options = { prefix: 'sk_test_', encoding, bytes };
        const key = generateApiKey(options);
        const body = key.slice('sk_test_'.length);
        expect(key).toHaveLength(apiKeyLength(options));
        expect(body).toHaveLength(encodedLength(bytes, encoding));
        expect(body).toMatch(ENCODING_PATTERNS[encoding]);
        expect(apiKeyEntropyBits(bytes)).toBe(bytes * 8);
      },
    );
  }

  it('produces distinct keys in bulk', () => {
    const keys = generateApiKeyBodies('base64url', 32, 20);
    expect(keys).toHaveLength(20);
    expect(new Set(keys).size).toBe(20);
  });

  it('rejects invalid prefixes', () => {
    expect(validateApiKeyPrefix('sk_live_')).toBeNull();
    expect(validateApiKeyPrefix('')).toBeNull();
    expect(validateApiKeyPrefix('has space')).toMatch(/only contain/);
    expect(validateApiKeyPrefix('x'.repeat(33))).toMatch(/32 characters/);
    expect(() => generateApiKey({ prefix: 'bad prefix', encoding: 'hex', bytes: 16 })).toThrow(
      RangeError,
    );
  });
});

describe('.env formatting', () => {
  it('formats a single value as NAME=value', () => {
    expect(toEnvLines('API_KEY', ['abc'])).toEqual(['API_KEY=abc']);
  });

  it('numbers keys when there are several values', () => {
    expect(toEnvLines('API_KEY', ['a', 'b'])).toEqual(['API_KEY_1=a', 'API_KEY_2=b']);
  });

  it('validates variable names', () => {
    expect(validateEnvVarName('API_KEY')).toBeNull();
    expect(validateEnvVarName('_private2')).toBeNull();
    expect(validateEnvVarName('')).toMatch(/Enter/);
    expect(validateEnvVarName('2FA')).toMatch(/digit/);
    expect(validateEnvVarName('API-KEY')).toMatch(/underscores/);
  });
});

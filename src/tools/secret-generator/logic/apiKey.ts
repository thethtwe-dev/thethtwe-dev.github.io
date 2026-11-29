import { generateBatch } from './batch';
import { encodeBytes, encodedLength, type SecretEncoding } from './encoding';
import { randomBytes } from './random';

export const API_KEY_BYTE_OPTIONS = [16, 24, 32, 48, 64] as const;
export type ApiKeyBytes = (typeof API_KEY_BYTE_OPTIONS)[number];

export const API_KEY_PREFIX_PRESETS = ['sk_live_', 'sk_test_', 'pk_live_', 'ak_'] as const;
export const API_KEY_PREFIX_MAX_LENGTH = 32;
const API_KEY_PREFIX_PATTERN = /^[A-Za-z0-9_-]*$/;

export interface ApiKeyOptions {
  prefix: string;
  encoding: SecretEncoding;
  bytes: ApiKeyBytes;
}

export const DEFAULT_API_KEY_OPTIONS: ApiKeyOptions = {
  prefix: '',
  encoding: 'base62',
  bytes: 32,
};

/** Returns an error message, or `null` when the prefix is valid (empty is valid). */
export function validateApiKeyPrefix(prefix: string): string | null {
  if (prefix.length > API_KEY_PREFIX_MAX_LENGTH) {
    return `Keep the prefix to ${API_KEY_PREFIX_MAX_LENGTH} characters or fewer.`;
  }
  if (!API_KEY_PREFIX_PATTERN.test(prefix)) {
    return 'Prefix may only contain letters, digits, “_” and “-”.';
  }
  return null;
}

/** Random part of a key: `bytes` random bytes in the chosen encoding. */
export function generateApiKeyBody(encoding: SecretEncoding, bytes: ApiKeyBytes): string {
  return encodeBytes(randomBytes(bytes), encoding);
}

export function generateApiKeyBodies(
  encoding: SecretEncoding,
  bytes: ApiKeyBytes,
  count: number,
): string[] {
  return generateBatch(count, () => generateApiKeyBody(encoding, bytes));
}

/** @throws RangeError for an invalid prefix. */
export function generateApiKey(options: ApiKeyOptions): string {
  const error = validateApiKeyPrefix(options.prefix);
  if (error) throw new RangeError(error);
  return options.prefix + generateApiKeyBody(options.encoding, options.bytes);
}

/** Total key length including the prefix. */
export function apiKeyLength(options: ApiKeyOptions): number {
  return options.prefix.length + encodedLength(options.bytes, options.encoding);
}

/** The prefix is public; only the random bytes count. */
export function apiKeyEntropyBits(bytes: ApiKeyBytes): number {
  return bytes * 8;
}

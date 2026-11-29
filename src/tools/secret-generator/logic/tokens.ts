import { generateBatch } from './batch';
import { toBase64Url, toHex } from '@/utils/encoding';

import { encodeBytes } from './encoding';
import { randomBytes, randomString } from './random';
import { uuidV4, uuidV7 } from './uuid';

export const TOKEN_PRESETS = [
  'jwt-secret',
  'uuid-v4',
  'uuid-v7',
  'nanoid',
  'webhook-secret',
  'hex-secret',
] as const;
export type TokenPreset = (typeof TOKEN_PRESETS)[number];

export type JwtSecretBits = 256 | 512;
export type JwtSecretEncoding = 'base64url' | 'hex';
export type HexSecretBytes = 16 | 32 | 64;

export const NANOID_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
export const NANOID_LENGTH = { min: 12, max: 64, default: 21 } as const;
export const WEBHOOK_SECRET_PREFIX = 'whsec_';
const WEBHOOK_SECRET_BYTES = 32;

export interface TokenOptions {
  preset: TokenPreset;
  jwtBits: JwtSecretBits;
  jwtEncoding: JwtSecretEncoding;
  nanoidLength: number;
  hexBytes: HexSecretBytes;
}

export const DEFAULT_TOKEN_OPTIONS: TokenOptions = {
  preset: 'jwt-secret',
  jwtBits: 256,
  jwtEncoding: 'base64url',
  nanoidLength: NANOID_LENGTH.default,
  hexBytes: 32,
};

/** Default `.env` variable per preset; `null` = identifiers, `.env` output not offered. */
export const TOKEN_ENV_DEFAULTS: Readonly<Record<TokenPreset, string | null>> = {
  'jwt-secret': 'JWT_SECRET',
  'uuid-v4': null,
  'uuid-v7': null,
  nanoid: null,
  'webhook-secret': 'WEBHOOK_SECRET',
  'hex-secret': 'SECRET_KEY',
};

/** URL-safe NanoID (`A-Za-z0-9_-`, 6 bits per character). */
export function nanoid(length: number = NANOID_LENGTH.default): string {
  return randomString(NANOID_ALPHABET, length);
}

export function generateToken(options: TokenOptions): string {
  switch (options.preset) {
    case 'jwt-secret':
      return encodeBytes(randomBytes(options.jwtBits / 8), options.jwtEncoding);
    case 'uuid-v4':
      return uuidV4();
    case 'uuid-v7':
      return uuidV7();
    case 'nanoid':
      return nanoid(options.nanoidLength);
    case 'webhook-secret':
      return WEBHOOK_SECRET_PREFIX + toBase64Url(randomBytes(WEBHOOK_SECRET_BYTES));
    case 'hex-secret':
      return toHex(randomBytes(options.hexBytes));
  }
}

export function generateTokens(options: TokenOptions, count: number): string[] {
  return generateBatch(count, () => generateToken(options));
}

/** Random (secret) bits per token. Timestamps, versions, variants and prefixes add none. */
export function tokenEntropyBits(options: TokenOptions): number {
  switch (options.preset) {
    case 'jwt-secret':
      return options.jwtBits;
    case 'uuid-v4':
      return 122;
    case 'uuid-v7':
      return 74;
    case 'nanoid':
      return options.nanoidLength * Math.log2(NANOID_ALPHABET.length);
    case 'webhook-secret':
      return WEBHOOK_SECRET_BYTES * 8;
    case 'hex-secret':
      return options.hexBytes * 8;
  }
}

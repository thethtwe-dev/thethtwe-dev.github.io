import { toHex } from '@/utils/encoding';

import { randomBytes, randomInt } from './random';

const MAX_UNIX_MS = 2 ** 48 - 1;
const RANDOM_BITS = 74n;
const RANDOM_MAX = (1n << RANDOM_BITS) - 1n;
const RAND_B_BITS = 62n;
const RAND_B_MASK = (1n << RAND_B_BITS) - 1n;

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` from 16 bytes. */
export function formatUuid(bytes: Uint8Array): string {
  if (bytes.length !== 16) throw new RangeError('formatUuid: expected 16 bytes');
  const hex = toHex(bytes);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * UUID version 4 (RFC 9562 §5.4, formerly RFC 4122): 122 random bits, version `0100`,
 * variant `10`. Built on `getRandomValues` so it also works outside secure contexts.
 */
export function uuidV4(): string {
  const bytes = randomBytes(16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  return formatUuid(bytes);
}

function randomBits74(): bigint {
  let value = 0n;
  for (const byte of randomBytes(10)) value = (value << 8n) | BigInt(byte);
  return value & RANDOM_MAX;
}

/**
 * Lay out a UUIDv7 (RFC 9562 §5.7): 48-bit big-endian Unix ms timestamp, version `0111`,
 * 12-bit `rand_a`, variant `10`, 62-bit `rand_b`. `random` supplies the 74 bits.
 */
export function buildUuidV7(unixMs: number, random: bigint): string {
  if (!Number.isInteger(unixMs) || unixMs < 0 || unixMs > MAX_UNIX_MS) {
    throw new RangeError('buildUuidV7: timestamp must fit in 48 bits');
  }
  if (random < 0n || random > RANDOM_MAX) {
    throw new RangeError('buildUuidV7: random must fit in 74 bits');
  }
  const bytes = new Uint8Array(16);
  const timestamp = BigInt(unixMs);
  for (let i = 0; i < 6; i += 1) {
    bytes[i] = Number((timestamp >> BigInt(40 - 8 * i)) & 0xffn);
  }
  const randA = random >> RAND_B_BITS; // 12 bits
  const randB = random & RAND_B_MASK; // 62 bits
  bytes[6] = 0x70 | Number(randA >> 8n);
  bytes[7] = Number(randA & 0xffn);
  bytes[8] = 0x80 | Number(randB >> 56n);
  for (let i = 9; i < 16; i += 1) {
    bytes[i] = Number((randB >> BigInt(8 * (15 - i))) & 0xffn);
  }
  return formatUuid(bytes);
}

/**
 * Create a UUIDv7 generator whose output is strictly increasing, even for many IDs in the
 * same millisecond or if the clock steps backwards.
 *
 * A new millisecond gets 74 fresh random bits. Within the same millisecond, the random field
 * is advanced by a random increment in [1, 2^32] — RFC 9562 §6.2 "Monotonic Random"
 * (Method 2). On the (astronomically rare) 74-bit overflow the timestamp borrows the next
 * millisecond and the random field is re-drawn.
 */
export function createUuidV7Generator(now: () => number = Date.now): () => string {
  let lastMs = -1;
  let lastRandom = 0n;

  return () => {
    let ms = Math.floor(now());
    let random: bigint;
    if (ms > lastMs) {
      random = randomBits74();
    } else {
      ms = lastMs;
      random = lastRandom + BigInt(randomInt(2 ** 32) + 1);
      if (random > RANDOM_MAX) {
        ms += 1;
        random = randomBits74();
      }
    }
    lastMs = ms;
    lastRandom = random;
    return buildUuidV7(ms, random);
  };
}

/** Shared app-wide generator so IDs stay ordered across batches in a session. */
export const uuidV7: () => string = createUuidV7Generator();

/** Unix ms timestamp stored in a UUIDv7. */
export function uuidV7Timestamp(uuid: string): number {
  return Number.parseInt(uuid.replace(/-/g, '').slice(0, 12), 16);
}

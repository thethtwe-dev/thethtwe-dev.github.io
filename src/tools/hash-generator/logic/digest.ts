import type { Bytes } from '@/utils/encoding';

export const HASH_ALGORITHMS = ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1'] as const;
export type HashAlgorithm = (typeof HASH_ALGORITHMS)[number];

/** Broken for collision resistance — shown for checksums/compatibility only. */
export const LEGACY_ALGORITHMS: ReadonlySet<HashAlgorithm> = new Set(['SHA-1']);

export const DIGEST_BITS: Readonly<Record<HashAlgorithm, number>> = {
  'SHA-1': 160,
  'SHA-256': 256,
  'SHA-384': 384,
  'SHA-512': 512,
};

export type Digests = Readonly<Record<HashAlgorithm, Bytes>>;

/** Largest file we read into memory for hashing (Web Crypto digests aren't streaming). */
export const MAX_FILE_BYTES = 512 * 1024 ** 2;

/** All supported digests of `data`, computed with `crypto.subtle.digest`. */
export async function digestAll(data: BufferSource): Promise<Digests> {
  const results = await Promise.all(
    HASH_ALGORITHMS.map(async (algorithm) => {
      const digest = new Uint8Array(await crypto.subtle.digest(algorithm, data));
      return [algorithm, digest] as const;
    }),
  );
  return Object.fromEntries(results) as Record<HashAlgorithm, Bytes>;
}

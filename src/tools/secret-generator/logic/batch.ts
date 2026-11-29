/** Bulk generation limits shared by every tab. */
export const BATCH_SIZE = { min: 1, max: 20, default: 1 } as const;

/** Run `generate` `count` times (count clamped to the allowed batch range). */
export function generateBatch(count: number, generate: () => string): string[] {
  const size = Math.min(BATCH_SIZE.max, Math.max(BATCH_SIZE.min, Math.trunc(count)));
  return Array.from({ length: size }, generate);
}

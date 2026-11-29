import { formatBytes } from '@/utils/format';

export const ACCEPTED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/bmp',
] as const;

const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.bmp'];

/** `accept` attribute for the file picker. */
export const ACCEPT_ATTRIBUTE = [...ACCEPTED_TYPES, ...ACCEPTED_EXTENSIONS].join(',');

export const MAX_FILES = 20;
export const MAX_FILE_BYTES = 50 * 1024 ** 2;

export interface FileLike {
  name: string;
  type: string;
  size: number;
}

export interface Rejected {
  name: string;
  reason: string;
}

/** Some browsers report an empty MIME type (e.g. for AVIF); fall back to the extension. */
export function isAcceptedImage(file: FileLike): boolean {
  if ((ACCEPTED_TYPES as readonly string[]).includes(file.type)) return true;
  if (file.type !== '') return false;
  const lower = file.name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

/** Split incoming files into accepted ones and rejections with a reason, respecting the batch limit. */
export function validateImageFiles<T extends FileLike>(
  files: readonly T[],
  existingCount: number,
): { accepted: T[]; rejected: Rejected[] } {
  const accepted: T[] = [];
  const rejected: Rejected[] = [];
  for (const file of files) {
    if (!isAcceptedImage(file)) {
      rejected.push({
        name: file.name,
        reason: 'Not a supported image (JPEG, PNG, WebP, GIF, AVIF or BMP).',
      });
    } else if (file.size > MAX_FILE_BYTES) {
      rejected.push({ name: file.name, reason: `Larger than ${formatBytes(MAX_FILE_BYTES)}.` });
    } else if (existingCount + accepted.length >= MAX_FILES) {
      rejected.push({ name: file.name, reason: `Batch limit of ${MAX_FILES} images reached.` });
    } else {
      accepted.push(file);
    }
  }
  return { accepted, rejected };
}

import { type FileLike, matchesFileType } from '@/utils/files';
import { formatBytes } from '@/utils/format';

const PDF_TYPES = ['application/pdf'];
const PDF_EXTENSIONS = ['.pdf'];
export const PDF_ACCEPT = [...PDF_TYPES, ...PDF_EXTENSIONS].join(',');

const IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/bmp',
];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.bmp'];
export const IMAGE_ACCEPT = [...IMAGE_TYPES, ...IMAGE_EXTENSIONS].join(',');

/** Per-file cap: pdf-lib holds the whole document (and the output) in memory. */
export const MAX_PDF_BYTES = 500 * 1024 ** 2;
export const MAX_IMAGE_BYTES = 50 * 1024 ** 2;
export const MAX_ITEMS = 100;
/** Above this combined input size the UI warns that the work happens in browser memory. */
export const LARGE_INPUT_BYTES = 100 * 1024 ** 2;

export type FileKind = 'pdf' | 'image';

export interface Rejected {
  name: string;
  reason: string;
}

export function isPdfFile(file: FileLike): boolean {
  return matchesFileType(file, PDF_TYPES, PDF_EXTENSIONS);
}

export function isImageFile(file: FileLike): boolean {
  return matchesFileType(file, IMAGE_TYPES, IMAGE_EXTENSIONS);
}

/** Split dropped files into accepted ones and rejections with a reason. */
export function validateFiles<T extends FileLike>(
  files: readonly T[],
  kind: FileKind,
  existingCount: number,
): { accepted: T[]; rejected: Rejected[] } {
  const accepted: T[] = [];
  const rejected: Rejected[] = [];
  const maxBytes = kind === 'pdf' ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
  for (const file of files) {
    if (!(kind === 'pdf' ? isPdfFile(file) : isImageFile(file))) {
      rejected.push({
        name: file.name,
        reason:
          kind === 'pdf'
            ? 'Not a PDF file.'
            : 'Not a supported image (JPEG, PNG, WebP, GIF, AVIF or BMP).',
      });
    } else if (file.size > maxBytes) {
      rejected.push({ name: file.name, reason: `Larger than ${formatBytes(maxBytes)}.` });
    } else if (existingCount + accepted.length >= MAX_ITEMS) {
      rejected.push({ name: file.name, reason: `Limit of ${String(MAX_ITEMS)} files reached.` });
    } else {
      accepted.push(file);
    }
  }
  return { accepted, rejected };
}

export function totalBytes(files: readonly FileLike[]): number {
  return files.reduce((total, file) => total + file.size, 0);
}

/** Move the item at `index` by `offset` (−1 up, +1 down); out-of-range moves return the input. */
export function moveItem<T>(items: readonly T[], index: number, offset: -1 | 1): readonly T[] {
  const target = index + offset;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(index, 1);
  if (item === undefined) return items;
  next.splice(target, 0, item);
  return next;
}

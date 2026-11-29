/** The parts of a `File` that validation needs (plain objects in tests). */
export interface FileLike {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}

/** File name without its last extension (dotfiles like `.env` keep their name). */
export function baseName(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}

const RESERVED_CHARACTERS = new Set(['\\', '/', ':', '*', '?', '"', '<', '>', '|']);

function isUnsafeCharacter(character: string): boolean {
  const code = character.codePointAt(0) ?? 0;
  return code < 0x20 || code === 0x7f || RESERVED_CHARACTERS.has(character);
}

/** Make a string safe as a download file name (no path, reserved or control characters). */
export function sanitizeFileName(name: string, fallback: string): string {
  const cleaned = Array.from(name, (character) => (isUnsafeCharacter(character) ? '-' : character))
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.-]+|[\s.]+$/g, '')
    .slice(0, 100)
    .trim();
  return cleaned === '' ? fallback : cleaned;
}

/**
 * A safe download name that ends with `.extension` (case-insensitive check):
 * `"Q3 report"` → `"Q3 report.pdf"`, `"a/b.PDF"` → `"a-b.PDF"`, `""` → `fallback`.
 */
export function ensureExtension(name: string, extension: string, fallback: string): string {
  const suffix = `.${extension}`;
  const trimmed = name.trim();
  const hasSuffix = trimmed.toLowerCase().endsWith(suffix);
  const stem = sanitizeFileName(hasSuffix ? trimmed.slice(0, -suffix.length) : trimmed, '');
  if (stem === '') return fallback;
  return stem + (hasSuffix ? trimmed.slice(-suffix.length) : suffix);
}

/**
 * Whether a file matches the accepted MIME types. Some browsers report an empty type
 * (e.g. for AVIF or on some platforms for PDF), so an empty type falls back to the extension.
 */
export function matchesFileType(
  file: FileLike,
  mimeTypes: readonly string[],
  extensions: readonly string[],
): boolean {
  if (mimeTypes.includes(file.type)) return true;
  if (file.type !== '') return false;
  const lower = file.name.toLowerCase();
  return extensions.some((extension) => lower.endsWith(extension));
}

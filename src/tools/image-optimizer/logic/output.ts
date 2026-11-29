export type OutputFormat = 'webp' | 'jpeg' | 'png';
export type Background = 'white' | 'black';

export const FORMAT_INFO: Readonly<
  Record<OutputFormat, { label: string; mime: string; extension: string; lossy: boolean }>
> = {
  webp: { label: 'WebP', mime: 'image/webp', extension: 'webp', lossy: true },
  jpeg: { label: 'JPEG', mime: 'image/jpeg', extension: 'jpg', lossy: true },
  png: { label: 'PNG', mime: 'image/png', extension: 'png', lossy: false },
};

export const BACKGROUND_COLORS: Readonly<Record<Background, string>> = {
  white: '#ffffff',
  black: '#000000',
};

export interface OptimizeSettings {
  format: OutputFormat;
  /** 10–100 (ignored for PNG). */
  quality: number;
  maxWidth: number | null;
  maxHeight: number | null;
  keepAspectRatio: boolean;
  doNotUpscale: boolean;
  /** Fill for transparent pixels when the output has no alpha (JPEG). */
  background: Background;
}

export const DEFAULT_SETTINGS: OptimizeSettings = {
  format: 'webp',
  quality: 82,
  maxWidth: null,
  maxHeight: null,
  keepAspectRatio: true,
  doNotUpscale: true,
  background: 'white',
};

export const QUALITY_RANGE = { min: 10, max: 100 } as const;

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

/** `holiday photo.HEIC.jpg` → `holiday photo.HEIC-optimized.webp`. */
export function outputFileName(originalName: string, format: OutputFormat): string {
  return `${sanitizeFileName(baseName(originalName), 'image')}-optimized.${FORMAT_INFO[format].extension}`;
}

export interface Savings {
  /** Positive when smaller, negative when the output is larger (one decimal). */
  percent: number;
  larger: boolean;
  bytes: number;
}

export function computeSavings(originalBytes: number, outputBytes: number): Savings {
  if (originalBytes <= 0) return { percent: 0, larger: outputBytes > 0, bytes: -outputBytes };
  const percent = Math.round((1 - outputBytes / originalBytes) * 1000) / 10;
  return { percent, larger: outputBytes > originalBytes, bytes: originalBytes - outputBytes };
}

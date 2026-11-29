/**
 * Byte-level JPEG helpers so photos can be embedded in a PDF without re-encoding (no quality
 * loss) and without leaking metadata. JPEG layout: SOI, marker segments (FFxx + 2-byte length),
 * then from SOS the entropy-coded scan data up to EOI. Progressive JPEGs have several scans with
 * table segments in between.
 */

const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;
const APP0 = 0xe0;
const APP1 = 0xe1;
const APP2 = 0xe2;
const APP14 = 0xee;

interface Segment {
  marker: number;
  /** Offset of the 0xFF that starts the marker. */
  start: number;
  /** Offset just past the segment (or past the scan data for SOS). */
  end: number;
}

function isStandalone(marker: number): boolean {
  return marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7);
}

/** After an SOS header, find the next marker that is not stuffing (FF00), a restart or fill. */
function scanEnd(bytes: Uint8Array, from: number): number {
  for (let i = from; i < bytes.length - 1; i += 1) {
    if (bytes[i] !== 0xff) continue;
    const next = bytes[i + 1] ?? 0;
    if (next === 0x00 || next === 0xff || (next >= 0xd0 && next <= 0xd7)) continue;
    return i;
  }
  return bytes.length;
}

/** Segments from SOI to EOI, or `null` if the bytes are not a well-formed JPEG. */
function readSegments(bytes: Uint8Array): { segments: Segment[]; end: number } | null {
  if (bytes[0] !== 0xff || bytes[1] !== SOI) return null;
  const segments: Segment[] = [];
  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    let markerAt = offset;
    while (bytes[markerAt + 1] === 0xff) markerAt += 1; // fill bytes
    const marker = bytes[markerAt + 1];
    if (marker === undefined) return null;
    if (marker === EOI) return { segments, end: markerAt + 2 };
    if (isStandalone(marker)) {
      offset = markerAt + 2;
      continue;
    }
    const high = bytes[markerAt + 2];
    const low = bytes[markerAt + 3];
    if (high === undefined || low === undefined) return null;
    const length = (high << 8) | low;
    if (length < 2) return null;
    let end = markerAt + 2 + length;
    if (end > bytes.length) return null;
    if (marker === SOS) end = scanEnd(bytes, end);
    segments.push({ marker, start: offset, end });
    offset = end;
  }
  return null; // no EOI
}

function startsWith(bytes: Uint8Array, at: number, ascii: string): boolean {
  for (let i = 0; i < ascii.length; i += 1) {
    if (bytes[at + i] !== ascii.charCodeAt(i)) return false;
  }
  return true;
}

export function isJpeg(bytes: Uint8Array): boolean {
  return readSegments(bytes) !== null;
}

/**
 * EXIF orientation (1–8) from the APP1 segment; 1 (upright) when absent or unreadable.
 * Values 2–8 mean the stored pixels must be flipped/rotated for display.
 */
export function readJpegOrientation(bytes: Uint8Array): number {
  const parsed = readSegments(bytes);
  if (!parsed) return 1;
  for (const segment of parsed.segments) {
    if (segment.marker !== APP1 || !startsWith(bytes, segment.start + 4, 'Exif\0\0')) continue;
    const tiff = segment.start + 10;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const limit = segment.end;
    if (tiff + 8 > limit) return 1;
    const little = startsWith(bytes, tiff, 'II');
    if (!little && !startsWith(bytes, tiff, 'MM')) return 1;
    const ifd = tiff + view.getUint32(tiff + 4, little);
    if (ifd + 2 > limit) return 1;
    const count = view.getUint16(ifd, little);
    for (let i = 0; i < count; i += 1) {
      const entry = ifd + 2 + i * 12;
      if (entry + 12 > limit) return 1;
      if (view.getUint16(entry, little) !== 0x0112) continue;
      const value = view.getUint16(entry + 8, little);
      return value >= 1 && value <= 8 ? value : 1;
    }
    return 1;
  }
  return 1;
}

/**
 * Copy of the JPEG with only the segments needed to decode it: drops EXIF/XMP (APP1), IPTC,
 * vendor APPn blocks, comments and multi-picture (MPF) data — including secondary images
 * phones append after the main image's EOI — while keeping JFIF (APP0), ICC colour
 * profiles (APP2 "ICC_PROFILE") and the Adobe colour-transform flag (APP14).
 * Returns `null` if the bytes are not a well-formed JPEG.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array<ArrayBuffer> | null {
  const parsed = readSegments(bytes);
  if (!parsed) return null;
  const kept = parsed.segments.filter((segment) => {
    const { marker } = segment;
    if (marker === APP0 || marker === APP14) return true;
    if (marker === APP2) return startsWith(bytes, segment.start + 4, 'ICC_PROFILE\0');
    if (marker >= APP1 && marker <= 0xef) return false; // other APPn
    return marker !== 0xfe; // COM
  });
  const size = 4 + kept.reduce((total, segment) => total + segment.end - segment.start, 0);
  const out = new Uint8Array(size);
  out.set([0xff, SOI], 0);
  let offset = 2;
  for (const segment of kept) {
    out.set(bytes.subarray(segment.start, segment.end), offset);
    offset += segment.end - segment.start;
  }
  out.set([0xff, EOI], offset);
  return out;
}

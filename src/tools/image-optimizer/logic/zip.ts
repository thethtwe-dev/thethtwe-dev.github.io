/**
 * Minimal ZIP writer (STORE method, no compression — images are already compressed).
 * Spec: PKWARE APPNOTE 6.3.x §4.3. Names are UTF-8 (general purpose flag bit 11).
 */

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

type Bytes = Uint8Array<ArrayBuffer>;

const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END_OF_CENTRAL_DIRECTORY = 0x06054b50;
const VERSION = 20;
const UTF8_FLAG = 0x0800;
const MAX_UINT32 = 0xffffffff;
const MAX_ENTRIES = 0xffff;

let crcTable: Uint32Array | undefined;

function getCrcTable(): Uint32Array {
  if (crcTable) return crcTable;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  crcTable = table;
  return table;
}

/** CRC-32 (IEEE 802.3), as used by ZIP, PNG and gzip. */
export function crc32(data: Uint8Array): number {
  const table = getCrcTable();
  let crc = MAX_UINT32;
  for (const byte of data) crc = (table[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ MAX_UINT32) >>> 0;
}

/** MS-DOS date/time fields (local time, 2-second resolution, years 1980–2107). */
export function dosDateTime(date: Date): { time: number; date: number } {
  const year = Math.min(Math.max(date.getFullYear(), 1980), 2107);
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

/** Returns the archive as parts (wrap in a `Blob`) so large batches are never copied into one buffer. */
export function createZip(entries: readonly ZipEntry[], modified: Date): Bytes[] {
  if (entries.length > MAX_ENTRIES) throw new RangeError('Too many files for a ZIP archive.');
  const encoder = new TextEncoder();
  const { time, date } = dosDateTime(modified);
  const parts: Bytes[] = [];
  const central: Bytes[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;
    if (offset + 30 + name.length + size > MAX_UINT32) {
      throw new RangeError('The archive would exceed 4 GiB.');
    }

    const local = new Uint8Array(30 + name.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, LOCAL_HEADER, true);
    view.setUint16(4, VERSION, true);
    view.setUint16(6, UTF8_FLAG, true);
    view.setUint16(8, 0, true); // method: store
    view.setUint16(10, time, true);
    view.setUint16(12, date, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, size, true);
    view.setUint32(22, size, true);
    view.setUint16(26, name.length, true);
    view.setUint16(28, 0, true);
    local.set(name, 30);
    parts.push(local, new Uint8Array(entry.data));

    const header = new Uint8Array(46 + name.length);
    const cd = new DataView(header.buffer);
    cd.setUint32(0, CENTRAL_HEADER, true);
    cd.setUint16(4, VERSION, true);
    cd.setUint16(6, VERSION, true);
    cd.setUint16(8, UTF8_FLAG, true);
    cd.setUint16(10, 0, true);
    cd.setUint16(12, time, true);
    cd.setUint16(14, date, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, size, true);
    cd.setUint32(24, size, true);
    cd.setUint16(28, name.length, true);
    // extra length, comment length, disk number, internal and external attributes: 0
    cd.setUint32(42, offset, true);
    header.set(name, 46);
    central.push(header);

    offset += local.length + size;
  }

  const centralSize = central.reduce((total, part) => total + part.length, 0);
  if (offset + centralSize > MAX_UINT32) throw new RangeError('The archive would exceed 4 GiB.');

  const end = new Uint8Array(22);
  const view = new DataView(end.buffer);
  view.setUint32(0, END_OF_CENTRAL_DIRECTORY, true);
  view.setUint16(8, entries.length, true);
  view.setUint16(10, entries.length, true);
  view.setUint32(12, centralSize, true);
  view.setUint32(16, offset, true);

  return [...parts, ...central, end];
}

/** Make names unique (case-insensitively): `a.webp`, `a (2).webp`, `a (3).webp`. */
export function uniqueFileNames(names: readonly string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const dot = name.lastIndexOf('.');
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : '';
    let candidate = name;
    for (let n = 2; used.has(candidate.toLowerCase()); n += 1) {
      candidate = `${stem} (${n})${extension}`;
    }
    used.add(candidate.toLowerCase());
    return candidate;
  });
}

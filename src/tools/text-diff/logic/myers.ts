/**
 * Myers' O(ND) difference algorithm ("An O(ND) Difference Algorithm and Its Variations",
 * 1986) over integer sequences. Returns a minimal edit script, or `null` when the edit
 * distance exceeds `maxEdits` (bounded time and memory for very different inputs).
 */

export type Edit =
  | { type: 'equal'; a: number; b: number }
  | { type: 'delete'; a: number }
  | { type: 'insert'; b: number };

export function myersDiff(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  maxEdits = Number.POSITIVE_INFINITY,
): Edit[] | null {
  const n = a.length;
  const m = b.length;

  // Trim the common prefix and suffix — cheap, and usually most of a real-world diff.
  let start = 0;
  while (start < n && start < m && a[start] === b[start]) start += 1;
  let endA = n;
  let endB = m;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }

  const middle = diffMiddle(a, b, start, endA, start, endB, maxEdits);
  if (middle === null) return null;

  const edits: Edit[] = [];
  for (let i = 0; i < start; i += 1) edits.push({ type: 'equal', a: i, b: i });
  edits.push(...middle);
  for (let i = 0; i < n - endA; i += 1) edits.push({ type: 'equal', a: endA + i, b: endB + i });
  return edits;
}

function diffMiddle(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
  maxEdits: number,
): Edit[] | null {
  const n = aEnd - aStart;
  const m = bEnd - bStart;
  if (n === 0)
    return Array.from({ length: m }, (_, i) => ({ type: 'insert' as const, b: bStart + i }));
  if (m === 0)
    return Array.from({ length: n }, (_, i) => ({ type: 'delete' as const, a: aStart + i }));

  const max = n + m;
  const offset = max + 1;
  const v = new Int32Array(2 * max + 3);
  // trace[d] holds v[k] for k ∈ [-d-1, d+1] as it was *before* step d.
  const trace: Int32Array[] = [];
  const limit = Math.min(max, maxEdits);

  for (let d = 0; d <= limit; d += 1) {
    trace.push(v.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && (v[offset + k - 1] ?? 0) < (v[offset + k + 1] ?? 0));
      let x = down ? (v[offset + k + 1] ?? 0) : (v[offset + k - 1] ?? 0) + 1;
      let y = x - k;
      while (x < n && y < m && a[aStart + x] === b[bStart + y]) {
        x += 1;
        y += 1;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) return backtrack(trace, n, m, aStart, bStart);
    }
  }
  return null;
}

function backtrack(
  trace: Int32Array[],
  n: number,
  m: number,
  aStart: number,
  bStart: number,
): Edit[] {
  const edits: Edit[] = [];
  let x = n;
  let y = m;
  for (let d = trace.length - 1; d >= 0; d -= 1) {
    const snapshot = trace[d];
    if (!snapshot) break;
    const at = (k: number) => snapshot[k + d + 1] ?? 0;
    const k = x - y;
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const prevX = at(prevK);
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      x -= 1;
      y -= 1;
      edits.push({ type: 'equal', a: aStart + x, b: bStart + y });
    }
    if (d > 0) {
      if (x === prevX) edits.push({ type: 'insert', b: bStart + prevY });
      else edits.push({ type: 'delete', a: aStart + prevX });
    }
    x = prevX;
    y = prevY;
  }
  return edits.reverse();
}

import type { DiffOptions, DiffRow, LineDiff } from './diff';
import { inlineDiff, type Segment } from './inline';

export interface ViewLine {
  line: number;
  text: string;
  /** Word-level highlights when paired with a line on the other side. */
  segments?: Segment[];
}

export type ViewItem =
  | { kind: 'equal'; oldLine: number; newLine: number; oldText: string; newText: string }
  | { kind: 'change'; deleted: ViewLine[]; inserted: ViewLine[] }
  | { kind: 'skip'; count: number };

export interface ViewOptions extends DiffOptions {
  /** Unchanged lines to keep around each change; `null` shows everything. */
  context: number | null;
}

type Block =
  | { kind: 'equal'; rows: Extract<DiffRow, { type: 'equal' }>[] }
  | {
      kind: 'change';
      deleted: Extract<DiffRow, { type: 'delete' }>[];
      inserted: Extract<DiffRow, { type: 'insert' }>[];
    };

/** Group rows into runs of unchanged lines and change blocks (deletions + insertions). */
function toBlocks(rows: readonly DiffRow[]): Block[] {
  const blocks: Block[] = [];
  for (const row of rows) {
    const last = blocks[blocks.length - 1];
    if (row.type === 'equal') {
      if (last?.kind === 'equal') last.rows.push(row);
      else blocks.push({ kind: 'equal', rows: [row] });
      continue;
    }
    let block = last?.kind === 'change' ? last : undefined;
    if (!block) {
      block = { kind: 'change', deleted: [], inserted: [] };
      blocks.push(block);
    }
    if (row.type === 'delete') block.deleted.push(row);
    else block.inserted.push(row);
  }
  return blocks;
}

/**
 * Turn diff rows into renderable items: change blocks with word-level highlights for paired
 * lines, and long unchanged runs collapsed to `skip` markers outside the context window.
 */
export function buildView(diff: LineDiff, options: ViewOptions): ViewItem[] {
  const blocks = toBlocks(diff.rows);
  const items: ViewItem[] = [];
  const equalItem = (row: Extract<DiffRow, { type: 'equal' }>): ViewItem => ({
    kind: 'equal',
    oldLine: row.oldLine,
    newLine: row.newLine,
    oldText: row.oldText,
    newText: row.newText,
  });

  blocks.forEach((block, index) => {
    if (block.kind === 'change') {
      const deleted: ViewLine[] = block.deleted.map((row) => ({
        line: row.oldLine,
        text: row.text,
      }));
      const inserted: ViewLine[] = block.inserted.map((row) => ({
        line: row.newLine,
        text: row.text,
      }));
      const pairs = Math.min(deleted.length, inserted.length);
      for (let i = 0; i < pairs; i += 1) {
        const left = deleted[i];
        const right = inserted[i];
        if (!left || !right) continue;
        const highlight = inlineDiff(left.text, right.text, options);
        if (highlight) {
          left.segments = highlight.old;
          right.segments = highlight.new;
        }
      }
      items.push({ kind: 'change', deleted, inserted });
      return;
    }

    const context = options.context;
    const rows = block.rows;
    if (context === null) {
      items.push(...rows.map(equalItem));
      return;
    }
    const isFirst = index === 0;
    const isLast = index === blocks.length - 1;
    const keepHead = isFirst ? 0 : context;
    const keepTail = isLast ? 0 : context;
    if (rows.length <= keepHead + keepTail) {
      items.push(...rows.map(equalItem));
      return;
    }
    items.push(...rows.slice(0, keepHead).map(equalItem));
    items.push({ kind: 'skip', count: rows.length - keepHead - keepTail });
    items.push(...rows.slice(rows.length - keepTail).map(equalItem));
  });
  return items;
}

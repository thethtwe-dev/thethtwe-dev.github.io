import type { JsonEntry, JsonNode } from './parse';

export type IndentStyle = '2' | '4' | 'tab';

export interface FormatOptions {
  indent: IndentStyle;
  minify: boolean;
  /** Sort object keys (recursively) by UTF-16 code unit order, like `Array#sort`. */
  sortKeys: boolean;
}

const INDENT_UNIT: Readonly<Record<IndentStyle, string>> = { '2': '  ', '4': '    ', tab: '\t' };

function orderedEntries(entries: readonly JsonEntry[], sortKeys: boolean): readonly JsonEntry[] {
  if (!sortKeys) return entries;
  return [...entries].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/**
 * Re-serialise an AST. Strings, keys and numbers are emitted exactly as written in the source
 * (escapes and number precision preserved); only whitespace — and key order with `sortKeys` —
 * changes. Pretty output matches `JSON.stringify(value, null, indent)` layout.
 */
export function formatJson(node: JsonNode, options: FormatOptions): string {
  const unit = INDENT_UNIT[options.indent];
  const out: string[] = [];

  function write(value: JsonNode, depth: number) {
    switch (value.type) {
      case 'string':
        out.push(value.raw);
        return;
      case 'number':
        out.push(value.raw);
        return;
      case 'boolean':
        out.push(value.value ? 'true' : 'false');
        return;
      case 'null':
        out.push('null');
        return;
      case 'array': {
        if (value.items.length === 0) {
          out.push('[]');
          return;
        }
        if (options.minify) {
          out.push('[');
          value.items.forEach((item, index) => {
            if (index > 0) out.push(',');
            write(item, depth + 1);
          });
          out.push(']');
          return;
        }
        const inner = unit.repeat(depth + 1);
        out.push('[\n');
        value.items.forEach((item, index) => {
          if (index > 0) out.push(',\n');
          out.push(inner);
          write(item, depth + 1);
        });
        out.push(`\n${unit.repeat(depth)}]`);
        return;
      }
      case 'object': {
        if (value.entries.length === 0) {
          out.push('{}');
          return;
        }
        const entries = orderedEntries(value.entries, options.sortKeys);
        if (options.minify) {
          out.push('{');
          entries.forEach((entry, index) => {
            if (index > 0) out.push(',');
            out.push(entry.rawKey, ':');
            write(entry.value, depth + 1);
          });
          out.push('}');
          return;
        }
        const inner = unit.repeat(depth + 1);
        out.push('{\n');
        entries.forEach((entry, index) => {
          if (index > 0) out.push(',\n');
          out.push(inner, entry.rawKey, ': ');
          write(entry.value, depth + 1);
        });
        out.push(`\n${unit.repeat(depth)}}`);
        return;
      }
    }
  }

  write(node, 0);
  return out.join('');
}

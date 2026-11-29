import type { JsonNode } from '../parse';

export type ValueKind = 'bool' | 'int' | 'double' | 'string' | 'array' | 'object';

/**
 * Inferred type of a JSON position, merged across every value seen there (e.g. all elements
 * of an array). `kinds` is the set of non-null kinds observed; `nullable` records a `null`.
 */
export interface TypeInfo {
  kinds: ReadonlySet<ValueKind>;
  nullable: boolean;
  /** Merged element type when `kinds` has `array` (null if every array seen was empty). */
  items: TypeInfo | null;
  /** Merged fields when `kinds` has `object`. */
  fields: ReadonlyMap<string, FieldInfo> | null;
  /** How many objects were merged — a field seen fewer times is optional. */
  objectCount: number;
}

export interface FieldInfo {
  type: TypeInfo;
  /** Number of merged objects that contained this key. */
  count: number;
}

const base = (): TypeInfo => ({
  kinds: new Set(),
  nullable: false,
  items: null,
  fields: null,
  objectCount: 0,
});

export function mergeTypes(a: TypeInfo, b: TypeInfo): TypeInfo {
  let fields: Map<string, FieldInfo> | null = null;
  if (a.fields && b.fields) {
    fields = new Map(a.fields);
    for (const [key, field] of b.fields) {
      const existing = fields.get(key);
      fields.set(
        key,
        existing
          ? { type: mergeTypes(existing.type, field.type), count: existing.count + field.count }
          : field,
      );
    }
  }
  return {
    kinds: new Set([...a.kinds, ...b.kinds]),
    nullable: a.nullable || b.nullable,
    items: a.items && b.items ? mergeTypes(a.items, b.items) : (a.items ?? b.items),
    fields: fields ?? a.fields ?? b.fields,
    objectCount: a.objectCount + b.objectCount,
  };
}

/** Infer a type from the AST. Numbers written with `.`/exponent are doubles, others ints. */
export function inferType(node: JsonNode): TypeInfo {
  switch (node.type) {
    case 'null':
      return { ...base(), nullable: true };
    case 'boolean':
      return { ...base(), kinds: new Set(['bool']) };
    case 'number':
      return { ...base(), kinds: new Set([/[.eE]/.test(node.raw) ? 'double' : 'int']) };
    case 'string':
      return { ...base(), kinds: new Set(['string']) };
    case 'array': {
      let items: TypeInfo | null = null;
      for (const item of node.items) {
        const inferred = inferType(item);
        items = items ? mergeTypes(items, inferred) : inferred;
      }
      return { ...base(), kinds: new Set(['array']), items };
    }
    case 'object': {
      const fields = new Map<string, FieldInfo>();
      // Duplicate keys: the last one wins, like JSON.parse.
      for (const entry of node.entries)
        fields.set(entry.key, { type: inferType(entry.value), count: 1 });
      return { ...base(), kinds: new Set(['object']), fields, objectCount: 1 };
    }
  }
}

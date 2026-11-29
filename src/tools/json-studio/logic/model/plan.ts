import type { TypeInfo } from './infer';
import { singularize, toTypeName } from './naming';

export interface ModelField {
  key: string;
  type: TypeInfo;
  /** Missing from at least one merged object. */
  optional: boolean;
}

export interface ModelClass {
  name: string;
  fields: ModelField[];
}

export interface ModelPlan {
  /** Root first, then nested types in discovery order. */
  classes: ModelClass[];
  /** Class name for each object-typed TypeInfo. */
  names: ReadonlyMap<TypeInfo, string>;
}

const signatures = new WeakMap<TypeInfo, string>();

/** Structural signature, so identical shapes share one class. */
function signature(type: TypeInfo): string {
  const cached = signatures.get(type);
  if (cached !== undefined) return cached;
  const parts = [[...type.kinds].sort().join('|'), type.nullable ? '?' : ''];
  if (type.items) parts.push(`[${signature(type.items)}]`);
  if (type.fields) {
    const fields = [...type.fields.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(
        ([key, field]) =>
          `${JSON.stringify(key)}${field.count < type.objectCount ? '?' : ''}:${signature(field.type)}`,
      );
    parts.push(`{${fields.join(',')}}`);
  }
  const result = parts.join('');
  signatures.set(type, result);
  return result;
}

/**
 * Assign class names to every object type reachable from `root` (named `rootName`). Array
 * element types get singular names (`orders` → `Order`); clashes are resolved with the parent
 * name (`UserAddress`) and then a numeric suffix.
 */
export function planModels(root: TypeInfo, rootName: string): ModelPlan {
  const classes: ModelClass[] = [];
  const names = new Map<TypeInfo, string>();
  const bySignature = new Map<string, string>();
  const used = new Set<string>();

  function claim(name: string, parent: string | null): string {
    if (!used.has(name)) return name;
    if (parent && !used.has(`${parent}${name}`)) return `${parent}${name}`;
    let index = 2;
    while (used.has(`${name}${index}`)) index += 1;
    return `${name}${index}`;
  }

  function visit(type: TypeInfo, suggested: string, parent: string | null) {
    if (type.kinds.has('object') && type.fields) {
      const sig = signature(type);
      const existing = bySignature.get(sig);
      if (existing !== undefined) {
        names.set(type, existing);
        return;
      }
      const name = claim(suggested, parent);
      used.add(name);
      names.set(type, name);
      bySignature.set(sig, name);
      const fields = [...type.fields.entries()].map(([key, field]) => ({
        key,
        type: field.type,
        optional: field.count < type.objectCount,
      }));
      classes.push({ name, fields });
      for (const field of fields) visit(field.type, toTypeName(field.key), name);
    }
    if (type.kinds.has('array') && type.items) {
      visit(type.items, parent === null ? suggested : toTypeName(singularize(suggested)), parent);
    }
  }

  visit(root, rootName, null);
  return { classes, names };
}

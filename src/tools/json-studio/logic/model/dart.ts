import type { JsonNode } from '../parse';
import { inferType, type TypeInfo } from './infer';
import { dartFieldName } from './naming';
import { type ModelClass, type ModelPlan, planModels } from './plan';

export interface DartOptions {
  copyWith: boolean;
}

export type GenerateResult = { ok: true; code: string } | { ok: false; message: string };

type Names = ModelPlan['names'];

const SCALAR: Readonly<Record<string, string>> = {
  bool: 'bool',
  int: 'int',
  double: 'double',
  string: 'String',
};

/** Dart type without nullability. Mixed kinds (other than int+double → num) become `dynamic`. */
function baseType(type: TypeInfo, names: Names): string {
  const kinds = [...type.kinds];
  if (kinds.length === 0) return 'dynamic';
  if (kinds.length === 2 && type.kinds.has('int') && type.kinds.has('double')) return 'num';
  const [kind] = kinds;
  if (kinds.length > 1 || kind === undefined) return 'dynamic';
  if (kind === 'object') return names.get(type) ?? 'Map<String, dynamic>';
  if (kind === 'array')
    return `List<${type.items ? fullType(type.items, type.items.nullable, names) : 'dynamic'}>`;
  return SCALAR[kind] ?? 'dynamic';
}

function fullType(type: TypeInfo, nullable: boolean, names: Names): string {
  const dart = baseType(type, names);
  return dart === 'dynamic' || !nullable ? dart : `${dart}?`;
}

const isClass = (type: TypeInfo, names: Names) =>
  type.kinds.size === 1 && type.kinds.has('object') && names.has(type);
const isList = (type: TypeInfo) => type.kinds.size === 1 && type.kinds.has('array');

function lambdaVar(depth: number) {
  return depth === 0 ? 'e' : `e${depth}`;
}

function fromJsonExpr(
  type: TypeInfo,
  access: string,
  nullable: boolean,
  names: Names,
  depth = 0,
): string {
  const dart = baseType(type, names);
  const q = nullable ? '?' : '';
  if (dart === 'dynamic') return access;
  if (dart === 'double') {
    return nullable ? `(${access} as num?)?.toDouble()` : `(${access} as num).toDouble()`;
  }
  if (isClass(type, names)) {
    const call = `${dart}.fromJson(${access} as Map<String, dynamic>)`;
    return nullable ? `${access} == null ? null : ${call}` : call;
  }
  if (isList(type)) {
    const items = type.items;
    if (!items || baseType(items, names) === 'dynamic') return `${access} as List<dynamic>${q}`;
    const v = lambdaVar(depth);
    const map = `.map((${v}) => ${fromJsonExpr(items, v, items.nullable, names, depth + 1)}).toList()`;
    return nullable ? `(${access} as List<dynamic>?)?${map}` : `(${access} as List<dynamic>)${map}`;
  }
  return `${access} as ${dart}${q}`;
}

function needsToJson(type: TypeInfo, names: Names): boolean {
  if (isClass(type, names)) return true;
  return isList(type) && type.items !== null && needsToJson(type.items, names);
}

function toJsonExpr(
  type: TypeInfo,
  name: string,
  nullable: boolean,
  names: Names,
  depth = 0,
): string {
  const q = nullable ? '?' : '';
  if (isClass(type, names)) return `${name}${q}.toJson()`;
  if (isList(type) && type.items && needsToJson(type.items, names)) {
    const v = lambdaVar(depth);
    return `${name}${q}.map((${v}) => ${toJsonExpr(type.items, v, type.items.nullable, names, depth + 1)}).toList()`;
  }
  return name;
}

/** Dart single-quoted string literal. */
function dartString(value: string): string {
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\$/g, '\\$')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
  return `'${escaped}'`;
}

function renderClass(model: ModelClass, names: Names, options: DartOptions): string[] {
  const used = new Set<string>();
  const fields = model.fields.map((field) => {
    let name = dartFieldName(field.key);
    for (let index = 2; used.has(name); index += 1) name = `${dartFieldName(field.key)}${index}`;
    used.add(name);
    const nullable = field.type.nullable || field.optional;
    return { ...field, name, nullable, dartType: fullType(field.type, nullable, names) };
  });
  const { name: className } = model;
  const lines = [`class ${className} {`];

  if (fields.length === 0) {
    lines.push(
      `  const ${className}();`,
      '',
      `  factory ${className}.fromJson(Map<String, dynamic> json) => const ${className}();`,
      '',
      '  Map<String, dynamic> toJson() => <String, dynamic>{};',
    );
    if (options.copyWith) lines.push('', `  ${className} copyWith() => const ${className}();`);
    lines.push('}');
    return lines;
  }

  lines.push(`  const ${className}({`);
  for (const field of fields) {
    const required = !field.nullable && field.dartType !== 'dynamic' ? 'required ' : '';
    lines.push(`    ${required}this.${field.name},`);
  }
  lines.push(
    '  });',
    '',
    `  factory ${className}.fromJson(Map<String, dynamic> json) {`,
    `    return ${className}(`,
  );
  for (const field of fields) {
    const access = `json[${dartString(field.key)}]`;
    lines.push(`      ${field.name}: ${fromJsonExpr(field.type, access, field.nullable, names)},`);
  }
  lines.push('    );', '  }', '');
  for (const field of fields) lines.push(`  final ${field.dartType} ${field.name};`);
  lines.push('', '  Map<String, dynamic> toJson() {', '    return <String, dynamic>{');
  for (const field of fields) {
    const entry = `${dartString(field.key)}: ${toJsonExpr(field.type, field.name, field.nullable, names)}`;
    // Keys missing from some samples are omitted when null, so round-trips stay lossless.
    lines.push(field.optional ? `      if (${field.name} != null) ${entry},` : `      ${entry},`);
  }
  lines.push('    };', '  }');

  if (options.copyWith) {
    lines.push('', `  ${className} copyWith({`);
    for (const field of fields) {
      const param =
        field.dartType === 'dynamic' || field.dartType.endsWith('?')
          ? field.dartType
          : `${field.dartType}?`;
      lines.push(`    ${param} ${field.name},`);
    }
    lines.push('  }) {', `    return ${className}(`);
    for (const field of fields)
      lines.push(`      ${field.name}: ${field.name} ?? this.${field.name},`);
    lines.push('    );', '  }');
  }
  lines.push('}');
  return lines;
}

const HEADER = [
  '// Generated by ThetHtwe Tools · JSON Studio — review before use.',
  '// Null-safe models with fromJson / toJson; JSON keys are preserved.',
];

/** Dart (Flutter) model classes for a JSON object, or an array of objects, at the root. */
export function generateDart(
  root: JsonNode,
  rootName: string,
  options: DartOptions,
): GenerateResult {
  const rootType = inferType(root);
  const objectRoot = rootType.kinds.size === 1 && rootType.kinds.has('object');
  const items = rootType.items;
  const arrayOfObjects =
    rootType.kinds.size === 1 &&
    rootType.kinds.has('array') &&
    items !== null &&
    items.kinds.size === 1 &&
    items.kinds.has('object');

  if (!objectRoot && !arrayOfObjects) {
    return {
      ok: false,
      message: 'Dart models need a JSON object, or an array of objects, at the root.',
    };
  }

  const plan = planModels(rootType, rootName);
  const lines = [...HEADER];
  if (arrayOfObjects) {
    lines.push(
      '//',
      '// The JSON root is an array. Parse it with:',
      `// final items = (jsonDecode(source) as List<dynamic>)`,
      `//     .map((e) => ${rootName}.fromJson(e as Map<String, dynamic>))`,
      '//     .toList();',
    );
  }
  for (const model of plan.classes) lines.push('', ...renderClass(model, plan.names, options));
  return { ok: true, code: `${lines.join('\n')}\n` };
}

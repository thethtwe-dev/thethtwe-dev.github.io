/** Identifier helpers for generated Dart / TypeScript code. */

const DART_RESERVED_FIELDS: ReadonlySet<string> = new Set([
  'abstract',
  'as',
  'assert',
  'async',
  'await',
  'base',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'covariant',
  'default',
  'deferred',
  'do',
  'dynamic',
  'else',
  'enum',
  'export',
  'extends',
  'extension',
  'external',
  'factory',
  'false',
  'final',
  'finally',
  'for',
  'get',
  'hide',
  'if',
  'implements',
  'import',
  'in',
  'interface',
  'is',
  'late',
  'library',
  'mixin',
  'new',
  'null',
  'of',
  'on',
  'operator',
  'part',
  'required',
  'rethrow',
  'return',
  'sealed',
  'set',
  'show',
  'static',
  'super',
  'switch',
  'sync',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typedef',
  'var',
  'void',
  'when',
  'while',
  'with',
  'yield',
  // Built-in type names and members generated classes already define.
  'int',
  'double',
  'num',
  'bool',
  'hashCode',
  'runtimeType',
  'toString',
  'noSuchMethod',
  'toJson',
  'fromJson',
  'copyWith',
  'json',
]);

/** Type names that would shadow core Dart or TypeScript types. */
export const RESERVED_TYPE_NAMES: ReadonlySet<string> = new Set([
  'Array',
  'Boolean',
  'Date',
  'DateTime',
  'Document',
  'Duration',
  'Element',
  'Enum',
  'Error',
  'Event',
  'Exception',
  'Function',
  'Future',
  'Iterable',
  'JSON',
  'List',
  'Map',
  'Math',
  'Never',
  'Node',
  'Null',
  'Number',
  'Object',
  'Omit',
  'Partial',
  'Pick',
  'Promise',
  'Readonly',
  'Record',
  'Required',
  'Request',
  'Response',
  'Set',
  'Stream',
  'String',
  'Symbol',
  'Type',
  'URL',
  'Uri',
  'Window',
]);

/** Split identifiers in any style: snake_case, kebab-case, camelCase, "Title Case", HTTPCode. */
export function splitWords(input: string): string[] {
  return input
    .replace(/['’]/g, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();

export function toPascalCase(input: string): string {
  return splitWords(input).map(capitalize).join('');
}

export function toCamelCase(input: string): string {
  const pascal = toPascalCase(input);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

export function toSnakeCase(input: string): string {
  return splitWords(input)
    .map((word) => word.toLowerCase())
    .join('_');
}

export function toKebabCase(input: string): string {
  return splitWords(input)
    .map((word) => word.toLowerCase())
    .join('-');
}

/** Valid, non-reserved Dart field name for a JSON key (e.g. `user_name` → `userName`). */
export function dartFieldName(key: string): string {
  let name = toCamelCase(key);
  if (name === '') name = 'field';
  if (/^\d/.test(name)) name = `field${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  if (DART_RESERVED_FIELDS.has(name)) name = `${name}Value`;
  return name;
}

/** PascalCase type name, never empty, never starting with a digit, never shadowing core types. */
export function toTypeName(input: string, fallback = 'Model'): string {
  let name = toPascalCase(input);
  if (name === '') name = fallback;
  if (/^\d/.test(name)) name = `${fallback}${name}`;
  if (RESERVED_TYPE_NAMES.has(name)) name = `${name}Model`;
  return name;
}

/** Root type name from free-form user input (defaults to `RootModel`). */
export function sanitizeRootName(input: string): string {
  return toTypeName(input, 'RootModel');
}

/** Best-effort English singular for naming array element types (`orders` → `Order`). */
export function singularize(name: string): string {
  if (/ies$/i.test(name) && name.length > 4) return `${name.slice(0, -3)}y`;
  if (/(ss|x|ch|sh|z)es$/i.test(name)) return name.slice(0, -2);
  if (/(us|ss|is)$/i.test(name)) return `${name}Item`;
  if (/s$/i.test(name) && name.length > 3) return name.slice(0, -1);
  return `${name}Item`;
}

export const TS_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

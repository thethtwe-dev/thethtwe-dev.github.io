import { describe, expect, it } from 'vitest';

import { parseJson } from '../parse';
import { generateTypeScript, type TypeScriptOptions } from './typescript';

function ts(json: string, options: Partial<TypeScriptOptions> = {}, rootName = 'RootModel') {
  const parsed = parseJson(json);
  if (!parsed.ok) throw new Error(parsed.error.message);
  const result = generateTypeScript(parsed.value, rootName, {
    declaration: 'interface',
    readonly: false,
    ...options,
  });
  if (!result.ok) throw new Error('generation failed');
  return result.code;
}

describe('generateTypeScript', () => {
  it('emits interfaces by default and type aliases on request', () => {
    expect(ts('{"a":1}')).toContain('export interface RootModel {\n  a: number;\n}');
    expect(ts('{"a":1}', { declaration: 'type' })).toContain(
      'export type RootModel = {\n  a: number;\n};',
    );
  });

  it('adds readonly modifiers when enabled', () => {
    expect(ts('{"a":"x"}', { readonly: true })).toContain('  readonly a: string;');
  });

  it('marks keys missing from some array items optional and null-seen values nullable', () => {
    const code = ts('{"items":[{"id":1,"note":null},{"id":2,"note":"x","extra":true}]}');
    expect(code).toContain('items: Item[];');
    expect(code).toContain('  note: string | null;');
    expect(code).toContain('  extra?: boolean;');
  });

  it('keeps original keys, quoting ones that are not identifiers', () => {
    const code = ts('{"user_name":"a","display-name":"b","2fa":true,"$ok":1}');
    expect(code).toContain('  user_name: string;');
    expect(code).toContain("  'display-name': string;");
    expect(code).toContain("  '2fa': boolean;");
    expect(code).toContain('  $ok: number;');
  });

  it('produces unions, nested arrays and unknown for empty arrays', () => {
    const code = ts('{"mixed":[1,"a",null],"grid":[[1]],"empty":[],"none":null}');
    expect(code).toContain('  mixed: (number | string | null)[];');
    expect(code).toContain('  grid: number[][];');
    expect(code).toContain('  empty: unknown[];');
    expect(code).toContain('  none: null;');
  });

  it('names nested types and reuses identical shapes', () => {
    const code = ts('{"home":{"city":"a"},"work":{"city":"b"},"orders":[{"id":1}]}');
    expect(code).toContain('  home: Home;');
    expect(code).toContain('  work: Home;');
    expect(code).toContain('export interface Order {');
  });

  it('supports array and primitive roots', () => {
    expect(ts('[{"a":1}]')).toContain('export type RootModelList = RootModel[];');
    expect(ts('[1,2]')).toContain('export type RootModel = number[];');
    expect(ts('"x"')).toContain('export type RootModel = string;');
  });

  it('uses Record<string, never> for empty objects', () => {
    expect(ts('{"meta":{}}')).toContain('export type Meta = Record<string, never>;');
  });
});

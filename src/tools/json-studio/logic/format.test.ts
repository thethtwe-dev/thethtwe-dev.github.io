import { describe, expect, it } from 'vitest';

import { formatJson, type FormatOptions } from './format';
import { parseJson } from './parse';
import { computeStats } from './stats';

const PRETTY_2: FormatOptions = { indent: '2', minify: false, sortKeys: false };

function format(text: string, options: Partial<FormatOptions> = {}) {
  const result = parseJson(text);
  if (!result.ok) throw new Error(result.error.message);
  return formatJson(result.value, { ...PRETTY_2, ...options });
}

const FIXTURES = [
  '{"name":"Ada","tags":["a","b"],"nested":{"empty":{},"list":[],"n":null,"t":true,"x":-1.5}}',
  '[1,[2,[3,[]]],{"a":[{"b":{}}]}]',
  '"just a string"',
  '42',
  '{}',
];

describe('formatJson', () => {
  it.each(FIXTURES)('matches JSON.stringify layout for %s', (text) => {
    const value: unknown = JSON.parse(text);
    expect(format(text)).toBe(JSON.stringify(value, null, 2));
    expect(format(text, { indent: '4' })).toBe(JSON.stringify(value, null, 4));
    expect(format(text, { indent: 'tab' })).toBe(JSON.stringify(value, null, '\t'));
    expect(format(text, { minify: true })).toBe(JSON.stringify(value));
  });

  it('sorts keys recursively, including inside arrays', () => {
    expect(
      format('{"b":1,"a":{"d":[{"z":1,"y":2}],"c":0}}', { sortKeys: true, minify: true }),
    ).toBe('{"a":{"c":0,"d":[{"y":2,"z":1}]},"b":1}');
  });

  it('preserves big-number precision and original escapes (unlike JSON.stringify)', () => {
    expect(
      format('{"id":12345678901234567890,"price":1.10,"s":"caf\\u00e9"}', { minify: true }),
    ).toBe('{"id":12345678901234567890,"price":1.10,"s":"caf\\u00e9"}');
  });

  it('minifies whitespace-heavy input', () => {
    expect(format(' {\n\t"a" : [ 1 , 2 ]\r\n} ', { minify: true })).toBe('{"a":[1,2]}');
  });
});

describe('computeStats', () => {
  it('reports size, type, key count / length and depth', () => {
    const text = '{"a":[1,{"b":[]}],"é":true}';
    const result = parseJson(text);
    if (!result.ok) throw new Error('parse failed');
    expect(computeStats(text, result.value)).toEqual({
      bytes: 28,
      type: 'object',
      size: 2,
      depth: 4,
    });
  });

  it('handles arrays and scalars', () => {
    const array = parseJson('[1,2,3]');
    const scalar = parseJson('"x"');
    if (!array.ok || !scalar.ok) throw new Error('parse failed');
    expect(computeStats('[1,2,3]', array.value)).toMatchObject({
      type: 'array',
      size: 3,
      depth: 1,
    });
    expect(computeStats('"x"', scalar.value)).toMatchObject({
      type: 'string',
      size: null,
      depth: 0,
    });
  });
});

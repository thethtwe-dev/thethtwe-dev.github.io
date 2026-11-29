import { describe, expect, it } from 'vitest';

import { errorExcerpt, locate, MAX_DEPTH, parseJson } from './parse';

function errorOf(text: string) {
  const result = parseJson(text);
  if (result.ok) throw new Error(`expected an error for ${text}`);
  return result.error;
}

/** Inputs whose validity must agree with JSON.parse. */
const DIFFERENTIAL_CASES = [
  '{}',
  '[]',
  '0',
  '-0',
  '1',
  '-1',
  '1.5',
  '1e10',
  '1E+2',
  '1e-7',
  '-0.0e0',
  '1e400',
  '12345678901234567890',
  '"text"',
  '""',
  'true',
  'false',
  'null',
  ' \t\r\n {"a" : [1 , 2]} \n',
  '"\\u00e9\\n\\t\\"\\\\\\/"',
  '"\\ud83d\\ude00"',
  '"\\ud800"',
  '"  "',
  '"😀"',
  '{"a":{"b":{"c":[[[]]]}}}',
  '{"a":1,"a":2}',
  '[1,[2,[3]],{"x":null}]',
  // invalid
  '',
  ' ',
  '{',
  '}',
  '[',
  '[1,]',
  '{"a":1,}',
  '{a:1}',
  "{'a':1}",
  "'x'",
  '01',
  '-01',
  '1.',
  '.5',
  '+1',
  '1e',
  '1e+',
  '-',
  '--1',
  'NaN',
  'Infinity',
  'True',
  'nul',
  'undefined',
  '"abc',
  '"a\nb"',
  '"\\x"',
  '"\\u12"',
  '"\\u12G4"',
  '[1 2]',
  '{"a" 1}',
  '{"a":1 "b":2}',
  '{} {}',
  '[] x',
  '{,}',
  '[,1]',
  '"\t"',
  '// c\n{}',
  '{"a":1}//',
];

describe('parseJson validity matches JSON.parse', () => {
  it.each(DIFFERENTIAL_CASES)('%j', (text) => {
    let expected = true;
    try {
      JSON.parse(text);
    } catch {
      expected = false;
    }
    expect(parseJson(text).ok).toBe(expected);
  });
});

describe('parseJson AST', () => {
  it('keeps number lexemes and string escapes exactly', () => {
    const result = parseJson('{"big":12345678901234567890,"f":1.0,"s":"caf\\u00e9"}');
    if (!result.ok || result.value.type !== 'object') throw new Error('parse failed');
    const [big, f, s] = result.value.entries;
    expect(big?.value).toEqual({ type: 'number', raw: '12345678901234567890' });
    expect(f?.value).toEqual({ type: 'number', raw: '1.0' });
    expect(s?.value).toEqual({ type: 'string', value: 'café', raw: '"caf\\u00e9"' });
    expect(s?.rawKey).toBe('"s"');
  });

  it('keeps duplicate keys in source order', () => {
    const result = parseJson('{"a":1,"a":2}');
    expect(result.ok && result.value.type === 'object' && result.value.entries.length).toBe(2);
  });

  it(`rejects nesting deeper than ${MAX_DEPTH}`, () => {
    expect(parseJson('['.repeat(MAX_DEPTH) + ']'.repeat(MAX_DEPTH)).ok).toBe(true);
    expect(errorOf('['.repeat(MAX_DEPTH + 1) + ']'.repeat(MAX_DEPTH + 1)).message).toMatch(
      /Nesting deeper/,
    );
  });
});

describe('parseJson errors', () => {
  it.each([
    ['{"a":1,}', 'Trailing comma before "}"', 1, 8],
    ['[1,2,]', 'Trailing comma before "]"', 1, 6],
    ['{"a":1 "b":2}', "Expected ',' or '}' after property value, found '\"'", 1, 8],
    ["{'a':1}", 'Property names must use double quotes', 1, 2],
    ['{"a" 1}', "Expected ':' after property name, found '1'", 1, 6],
    ['[1 2]', "Expected ',' or ']' after array element, found '2'", 1, 4],
    ['"abc', 'Unterminated string', 1, 1],
    ['"a\\x"', 'Invalid escape sequence \\x', 1, 3],
    ['"\\u12"', 'Invalid \\u escape: expected 4 hex digits', 1, 2],
    ['01', 'Numbers cannot have leading zeros', 1, 1],
    ['1.', 'Invalid number', 1, 2],
    ['{"a":}', "Unexpected '}': expected a value", 1, 6],
    ['[', 'Unexpected end of input: expected a value', 1, 2],
    ['{} x', "Unexpected 'x' after the JSON value", 1, 4],
    ['NaN', "Unexpected 'N': expected a value", 1, 1],
  ])('%j → %s at %i:%i', (text, message, line, column) => {
    expect(errorOf(text)).toMatchObject({ message, line, column });
  });

  it('reports line and column across LF and CRLF line endings', () => {
    expect(errorOf('{\n  "a": 1,\n  "b": tru\n}')).toMatchObject({ line: 3, column: 8 });
    expect(errorOf('{\r\n  "a": 1\r\n  "b": 2\r\n}')).toMatchObject({ line: 3, column: 3 });
  });

  it('describes unescaped control characters', () => {
    expect(errorOf('"a\tb"').message).toBe('Unescaped control character U+0009 in string');
    expect(errorOf('"a\nb"').message).toMatch(/line break inside a string/);
  });
});

describe('locate / errorExcerpt', () => {
  it('locates offsets', () => {
    expect(locate('ab\ncd', 4)).toEqual({ line: 2, column: 2 });
    expect(locate('abc', 0)).toEqual({ line: 1, column: 1 });
  });

  it('returns the offending line with a caret offset', () => {
    const text = '{\n  "a": 1 2\n}';
    expect(errorExcerpt(text, errorOf(text))).toEqual({ line: '  "a": 1 2', caret: 9 });
  });

  it('windows very long lines around the error', () => {
    const text = `[${'1,'.repeat(200)}x]`;
    const { line, caret } = errorExcerpt(text, errorOf(text), 40);
    expect(line.startsWith('…')).toBe(true);
    expect(line.charAt(caret)).toBe('x');
  });
});

import { describe, expect, it } from 'vitest';

import { PRESETS, SAMPLE } from './presets';
import {
  advanceIndex,
  buildSegments,
  captureGroupNames,
  compileRegex,
  normalizeFlags,
  parseRegexLiteral,
  runRegex,
  type RunRequest,
} from './regex';

function run(
  pattern: string,
  flags: string,
  input: string,
  replacement: string | null = null,
  maxMatches?: number,
) {
  const request: RunRequest = {
    pattern,
    flags,
    input,
    replacement,
    ...(maxMatches ? { maxMatches } : {}),
  };
  const response = runRegex(request);
  if (!response.ok) throw new Error(response.error);
  return response.result;
}

describe('compileRegex', () => {
  it('compiles valid patterns', () => {
    expect(compileRegex('a+', 'gi').ok).toBe(true);
  });

  it('returns the engine message without its "Invalid regular expression" prefix', () => {
    const result = compileRegex('(abc', 'g');
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^Unterminated group$|unterminated/i);
    expect(!result.ok && result.error).not.toMatch(/^Invalid regular expression/);
    expect(compileRegex('a', 'gg')).toMatchObject({ ok: false });
  });
});

describe('literal and flag parsing', () => {
  it('splits /pattern/flags literals', () => {
    expect(parseRegexLiteral('/ab+c/gi')).toEqual({ pattern: 'ab+c', flags: 'gi' });
    expect(parseRegexLiteral('/a\\/b/')).toEqual({ pattern: 'a\\/b', flags: '' });
    expect(parseRegexLiteral('/x/z')).toBeNull();
    expect(parseRegexLiteral('abc')).toBeNull();
  });

  it('normalizes flag order', () => {
    expect(normalizeFlags('umgsi')).toBe('gimsu');
  });
});

describe('captureGroupNames', () => {
  it('numbers capturing groups, skipping escapes, classes and non-capturing groups', () => {
    const pattern = String.raw`(a)(?<word>b)(?:c)(?=d)(?<!e)[(](\()(?<n2>f)(?<=g)`;
    expect(captureGroupNames(pattern)).toEqual([null, 'word', null, 'n2']);
    expect(new RegExp(pattern).exec('abc') === null).toBe(true); // just proves it compiles
  });
});

describe('runRegex', () => {
  it('finds global matches with numbered and named groups and their ranges', () => {
    const result = run(SAMPLE.pattern, SAMPLE.flags, SAMPLE.input);
    expect(result.matches.map((match) => match.text)).toEqual([
      'ada@example.com',
      'grace.hopper@navy.mil',
      'linus@kernel.org',
    ]);
    const [first] = result.matches;
    expect(first).toMatchObject({ index: 0, start: 5, end: 20 });
    expect(first?.groups).toEqual([
      { number: 1, name: 'user', value: 'ada', start: 5, end: 8 },
      { number: 2, name: 'domain', value: 'example.com', start: 9, end: 20 },
    ]);
  });

  it('returns only the first match without the g flag', () => {
    expect(run('\\d+', '', 'a1 b22 c333').matches.map((match) => match.text)).toEqual(['1']);
  });

  it('reports non-participating groups as undefined', () => {
    const [match] = run('(a)|(b)', 'g', 'b').matches;
    expect(match?.groups.map((group) => group.value)).toEqual([undefined, 'b']);
    expect(match?.groups[0]).toMatchObject({ start: null, end: null });
  });

  it.each([
    ['a*', 'g', 'baaab'],
    ['', 'g', 'abc'],
    ['^', 'gm', 'one\ntwo\nthree'],
    ['\\b', 'g', 'hi there'],
    ['(?:)', 'gu', '😀a😀'],
    ['(?:)', 'g', '😀a'],
    ['x?', 'gi', 'XaxX'],
  ])('handles zero-length matches exactly like matchAll: /%s/%s', (pattern, flags, input) => {
    const expected = [...input.matchAll(new RegExp(pattern, flags))].map((match) => [
      match.index,
      match[0],
    ]);
    expect(run(pattern, flags, input).matches.map((match) => [match.start, match.text])).toEqual(
      expected,
    );
  });

  it('caps the number of collected matches', () => {
    const result = run('a', 'g', 'a'.repeat(50), null, 10);
    expect(result.matches).toHaveLength(10);
    expect(result.truncated).toBe(true);
  });

  it('replaces with $1, $<name>, $& and $$ templates', () => {
    expect(run(SAMPLE.pattern, 'g', 'x ada@example.com y', SAMPLE.replacement).replaced).toBe(
      'x ada at example.com y',
    );
    expect(run('(\\w+)@(\\w+)', '', 'a@b c@d', '$2@$1').replaced).toBe('b@a c@d');
    expect(run('\\d+', 'g', 'a1 b22', '[$&]').replaced).toBe('a[1] b[22]');
    expect(run('\\d', 'g', '5', '$$').replaced).toBe('$');
    expect(run('\\d', 'g', '5', null).replaced).toBeNull();
  });

  it('reports syntax errors', () => {
    expect(runRegex({ pattern: '[', flags: '', input: 'x', replacement: null })).toMatchObject({
      ok: false,
    });
  });
});

describe('advanceIndex and buildSegments', () => {
  it('steps over surrogate pairs only in unicode mode', () => {
    expect(advanceIndex('😀a', 0, true)).toBe(2);
    expect(advanceIndex('😀a', 0, false)).toBe(1);
    expect(advanceIndex('ab', 0, true)).toBe(1);
  });

  it('splits text around matches and marks empty matches', () => {
    const input = 'say hi, hi!';
    expect(buildSegments(input, run('hi', 'g', input).matches)).toEqual([
      { kind: 'text', text: 'say ' },
      { kind: 'match', text: 'hi', match: 0 },
      { kind: 'text', text: ', ' },
      { kind: 'match', text: 'hi', match: 1 },
      { kind: 'text', text: '!' },
    ]);
    expect(buildSegments('ab', run('', 'g', 'ab').matches)).toEqual([
      { kind: 'empty', match: 0 },
      { kind: 'text', text: 'a' },
      { kind: 'empty', match: 1 },
      { kind: 'text', text: 'b' },
      { kind: 'empty', match: 2 },
    ]);
  });
});

describe('presets', () => {
  const expected: Record<string, string[]> = {
    email: ['ada@example.com', 'grace.hopper+navy@mail.us.mil'],
    url: ['https://developer.mozilla.org/en-US/docs/Web', 'HTTP://example.com/a?b=1#c'],
    ipv4: ['192.168.1.1', '8.8.8.8', '10.0.0.255'],
    uuid: ['3f2504e0-4f89-41d3-9a0c-0305e82c3301', '01893F2B-7C4A-7D2E-8B1A-5C6D7E8F9A0B'],
    semver: ['1.0.0', '2.10.3-beta.1+build.5', '0.0.1-alpha'],
    'iso-date': ['2026-11-29', '2026-12-01'],
    'hex-color': ['#10b981', '#fff', '#00000080'],
  };

  it.each(PRESETS.map((preset) => [preset.id, preset] as const))(
    '%s matches its sample as expected',
    (id, preset) => {
      const result = run(preset.pattern, preset.flags, preset.sample, preset.replacement ?? null);
      expect(result.matches.map((match) => match.text)).toEqual(expected[id]);
    },
  );

  it('uses named groups in the ISO date replacement', () => {
    const preset = PRESETS.find((item) => item.id === 'iso-date');
    if (!preset) throw new Error('missing preset');
    expect(
      run(preset.pattern, preset.flags, preset.sample, preset.replacement ?? null).replaced,
    ).toBe('Released 29/11/2026, patched 01/12/2026; not 2026-13-40.');
  });
});

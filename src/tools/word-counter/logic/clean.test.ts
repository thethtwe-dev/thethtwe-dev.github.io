import { describe, expect, it } from 'vitest';

import { convertCase, identifierWords } from './case';
import {
  collapseSpaces,
  removeDuplicateLines,
  removeEmptyLines,
  reverseLines,
  sortLines,
  stripHtmlTags,
  trimLines,
} from './clean';
import { applyAction, createHistory, MAX_UNDO_STEPS, setText, undo } from './history';
import { decodeEntities, stripHtml } from './html';

describe('line cleaners', () => {
  it('trims lines and reports how many changed', () => {
    expect(trimLines('  a  \nb\n\tc\n')).toEqual({ text: 'a\nb\nc\n', message: 'Trimmed 2 lines' });
    expect(trimLines('a\nb').message).toBe('No lines needed trimming');
  });

  it('collapses runs of spaces and tabs, but not line breaks or indentation', () => {
    expect(collapseSpaces('a   b\t\tc  \n  d    e')).toEqual({
      text: 'a b c  \n  d e',
      message: 'Collapsed 3 runs of spaces',
    });
    expect(collapseSpaces('a b').message).toBe('No extra spaces found');
  });

  it('removes empty and whitespace-only lines, keeping CRLF line breaks', () => {
    expect(removeEmptyLines('a\r\n\r\n  \r\nb\r\n')).toEqual({
      text: 'a\r\nb\r\n',
      message: 'Removed 2 empty lines',
    });
  });

  it('removes duplicate lines in order, case-sensitively or not', () => {
    const text = 'apple\nBanana\napple\n\nbanana\n\nAPPLE';
    expect(removeDuplicateLines(text, true)).toEqual({
      text: 'apple\nBanana\n\nbanana\n\nAPPLE',
      message: 'Removed 1 duplicate line',
    });
    expect(removeDuplicateLines(text, false)).toEqual({
      text: 'apple\nBanana\n\n',
      message: 'Removed 3 duplicate lines',
    });
  });

  it('sorts naturally and case-insensitively, by length, and reverses', () => {
    const text = 'item10\nBanana\nitem2\napple\n';
    expect(sortLines(text, 'az')).toEqual({
      text: 'apple\nBanana\nitem2\nitem10\n',
      message: 'Sorted 4 lines A → Z',
    });
    expect(sortLines(text, 'za').text).toBe('item10\nitem2\nBanana\napple\n');
    expect(sortLines('ccc\na\nbb\nd', 'length').text).toBe('a\nd\nbb\nccc');
    expect(sortLines('😀😀\nabc', 'length').text).toBe('😀😀\nabc'); // code points, not UTF-16
    expect(reverseLines('1\n2\n3')).toEqual({ text: '3\n2\n1', message: 'Reversed 3 lines' });
    expect(reverseLines('').text).toBe('');
  });
});

describe('stripHtml', () => {
  it('removes tags and keeps text, with block elements on separate lines', () => {
    expect(
      stripHtml('<h1>Title</h1><p>Hello <b>world</b>!</p><ul><li>One</li><li>Two</li></ul>'),
    ).toEqual({
      text: 'Title\nHello world!\nOne\nTwo',
      removed: 12,
    });
    expect(stripHtml('Line one<br>Line two<br/>Line three').text).toBe(
      'Line one\nLine two\nLine three',
    );
  });

  it('drops scripts, styles, comments and declarations with their contents', () => {
    const html =
      '<!DOCTYPE html><?xml version="1.0"?><style>p{color:red}</style>' +
      '<script type="module">alert("<b>x</b>")</script><!-- secret -->Visible<SCRIPT>x()</SCRIPT>';
    expect(stripHtml(html).text).toBe('Visible');
  });

  it('handles > inside quoted attributes and keeps non-tag < as text', () => {
    expect(stripHtml('<a title="x > y" href=\'a>b\'>link</a>').text).toBe('link');
    expect(stripHtml('if a < b and c > d').text).toBe('if a < b and c > d');
    expect(stripHtml('5 <3 and <b').text).toBe('5 <3 and <b');
    expect(stripHtml('<![CDATA[raw <text>]]> after').text).toBe('raw <text> after');
  });

  it('decodes character references', () => {
    expect(
      stripHtml('Fish &amp; chips &lt;3 &copy;&nbsp;2026 &#169; &#x1F600; &unknown;').text,
    ).toBe('Fish & chips <3 © 2026 © 😀 &unknown;');
    expect(decodeEntities('&#0; &#x110000; &#xD800;')).toBe('\uFFFD \uFFFD \uFFFD');
  });

  it('reports when there is nothing to strip', () => {
    expect(stripHtmlTags('plain text')).toEqual({
      text: 'plain text',
      message: 'No HTML tags found',
    });
    expect(stripHtmlTags('<i>a</i>').message).toBe('Removed 2 HTML tags');
  });
});

describe('convertCase', () => {
  const text = "the quick BROWN fox's e-mail: a tale of two cities";

  it('converts upper, lower, title and sentence case', () => {
    expect(convertCase('Ünïcode ß', 'upper')).toBe('ÜNÏCODE SS');
    expect(convertCase('HeLLo', 'lower')).toBe('hello');
    expect(convertCase(text, 'title')).toBe("The Quick Brown Fox's E-Mail: A Tale of Two Cities");
    expect(convertCase('the end of the road\nin the dark', 'title')).toBe(
      'The End of the Road\nIn the Dark',
    );
    expect(convertCase("HELLO THERE. i think i'm fine! yes?\nnew line", 'sentence')).toBe(
      "Hello there. I think I'm fine! Yes?\nNew line",
    );
  });

  it('converts each line to camel, Pascal, snake and kebab case', () => {
    expect(convertCase('Hello world foo', 'camel')).toBe('helloWorldFoo');
    expect(convertCase("don't stop me now", 'pascal')).toBe('DontStopMeNow');
    expect(convertCase('XMLHttpRequest version2', 'snake')).toBe('xml_http_request_version_2');
    expect(convertCase('user ID\r\nfirst-name', 'kebab')).toBe('user-id\r\nfirst-name');
    expect(convertCase('  \nCafé crème', 'camel')).toBe('\ncaféCrème');
    expect(identifierWords('parseHTMLString2Go')).toEqual(['parse', 'HTML', 'String', '2', 'Go']);
  });
});

describe('history', () => {
  it('records actions, not typing, and undoes them in order', () => {
    let state = createHistory('a');
    state = setText(state, 'ab');
    expect(state.past).toHaveLength(0);

    state = applyAction(state, 'AB', 'UPPERCASE');
    state = applyAction(state, 'AB', 'UPPERCASE'); // no change → no step
    state = applyAction(state, 'BA', 'Reverse');
    expect(state.past.map((step) => step.label)).toEqual(['UPPERCASE', 'Reverse']);

    let result = undo(state);
    expect(result).toMatchObject({ label: 'Reverse', state: { text: 'AB' } });
    result = undo(result.state);
    expect(result).toMatchObject({ label: 'UPPERCASE', state: { text: 'ab' } });
    expect(undo(result.state).label).toBeNull();
  });

  it(`keeps at most ${String(MAX_UNDO_STEPS)} steps`, () => {
    let state = createHistory('');
    for (let i = 1; i <= MAX_UNDO_STEPS + 5; i += 1) state = applyAction(state, String(i), 'x');
    expect(state.past).toHaveLength(MAX_UNDO_STEPS);
    expect(state.past[0]?.text).toBe('5');
  });
});

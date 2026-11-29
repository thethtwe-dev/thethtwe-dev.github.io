import { describe, expect, it } from 'vitest';

import { decodeEntities, decodeEntitiesCounted, encodeEntities } from './entities';

const cp = (...codes: number[]) => String.fromCodePoint(...codes);

describe('decodeEntities', () => {
  it('decodes named, decimal and hexadecimal references', () => {
    expect(decodeEntities('Fish &amp; chips &lt;3 &copy; 2026')).toBe('Fish & chips <3 © 2026');
    expect(decodeEntities('&#169; &#xA9; &#x1F600; &#X1f600;')).toBe('© © 😀 😀');
    expect(decodeEntities('a&nbsp;b')).toBe(`a${cp(0xa0)}b`);
    expect(decodeEntities('&hellip;&mdash;&rarr;&ne;&hearts;')).toBe('…—→≠♥');
  });

  it('is case-sensitive like HTML, with the legacy upper-case names', () => {
    expect(decodeEntities('&prime; &Prime;')).toBe(`${cp(0x2032)} ${cp(0x2033)}`);
    expect(decodeEntities('&AMP; &Amp;')).toBe('& &Amp;');
  });

  it('maps 0x80–0x9F through Windows-1252 and replaces invalid code points', () => {
    expect(decodeEntities('&#128;&#150;&#153;')).toBe('€–™');
    expect(decodeEntities('&#0; &#xD800; &#x110000; &#99999999999999999999;')).toBe(
      [cp(0xfffd), cp(0xfffd), cp(0xfffd), cp(0xfffd)].join(' '),
    );
  });

  it('leaves unknown or malformed references alone and counts replacements', () => {
    expect(decodeEntitiesCounted('&unknown; &amp &#; & a &lt;')).toEqual({
      text: '&unknown; &amp &#; & a <',
      count: 1,
    });
  });
});

describe('encodeEntities', () => {
  it('escapes the five HTML-special characters', () => {
    expect(encodeEntities(`<a href="x">Tom & Jerry's</a>`, 'minimal')).toEqual({
      text: '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;',
      count: 8,
    });
  });

  it('optionally writes non-ASCII as numeric references, one per code point', () => {
    expect(encodeEntities('café 😀 မ', 'non-ascii')).toEqual({
      text: 'caf&#xE9; &#x1F600; &#x1019;',
      count: 3,
    });
    expect(encodeEntities('café', 'minimal').text).toBe('café');
  });

  it('round-trips', () => {
    const text = `<p class="x">“Quotes” & 'apostrophes' — မင်္ဂလာပါ 👨‍👩‍👧</p>`;
    expect(decodeEntities(encodeEntities(text, 'non-ascii').text)).toBe(text);
    expect(decodeEntities(encodeEntities(text, 'minimal').text)).toBe(text);
  });
});

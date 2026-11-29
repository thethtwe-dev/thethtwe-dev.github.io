/**
 * HTML character references, as plain string processing — no DOM, no `innerHTML`, no
 * `DOMParser`, so text is never parsed as live HTML.
 */

/**
 * Common named references as [name, code point]. Names are case-sensitive (`&Prime;` ≠
 * `&prime;`), with the legacy upper-case forms (`&AMP;`, `&COPY;`…) included. Unknown names are
 * left as written.
 */
const NAMED: readonly (readonly [string, number])[] = [
  ['amp', 0x0026],
  ['lt', 0x003c],
  ['gt', 0x003e],
  ['quot', 0x0022],
  ['apos', 0x0027],
  ['nbsp', 0x00a0],
  ['iexcl', 0x00a1],
  ['cent', 0x00a2],
  ['pound', 0x00a3],
  ['curren', 0x00a4],
  ['yen', 0x00a5],
  ['brvbar', 0x00a6],
  ['sect', 0x00a7],
  ['uml', 0x00a8],
  ['copy', 0x00a9],
  ['ordf', 0x00aa],
  ['laquo', 0x00ab],
  ['not', 0x00ac],
  ['shy', 0x00ad],
  ['reg', 0x00ae],
  ['macr', 0x00af],
  ['deg', 0x00b0],
  ['plusmn', 0x00b1],
  ['sup2', 0x00b2],
  ['sup3', 0x00b3],
  ['acute', 0x00b4],
  ['micro', 0x00b5],
  ['para', 0x00b6],
  ['middot', 0x00b7],
  ['cedil', 0x00b8],
  ['sup1', 0x00b9],
  ['ordm', 0x00ba],
  ['raquo', 0x00bb],
  ['frac14', 0x00bc],
  ['frac12', 0x00bd],
  ['frac34', 0x00be],
  ['iquest', 0x00bf],
  ['times', 0x00d7],
  ['divide', 0x00f7],
  ['ensp', 0x2002],
  ['emsp', 0x2003],
  ['thinsp', 0x2009],
  ['zwnj', 0x200c],
  ['zwj', 0x200d],
  ['lrm', 0x200e],
  ['rlm', 0x200f],
  ['ndash', 0x2013],
  ['mdash', 0x2014],
  ['lsquo', 0x2018],
  ['rsquo', 0x2019],
  ['sbquo', 0x201a],
  ['ldquo', 0x201c],
  ['rdquo', 0x201d],
  ['bdquo', 0x201e],
  ['dagger', 0x2020],
  ['Dagger', 0x2021],
  ['bull', 0x2022],
  ['hellip', 0x2026],
  ['permil', 0x2030],
  ['prime', 0x2032],
  ['Prime', 0x2033],
  ['lsaquo', 0x2039],
  ['rsaquo', 0x203a],
  ['oline', 0x203e],
  ['frasl', 0x2044],
  ['euro', 0x20ac],
  ['trade', 0x2122],
  ['larr', 0x2190],
  ['uarr', 0x2191],
  ['rarr', 0x2192],
  ['darr', 0x2193],
  ['harr', 0x2194],
  ['crarr', 0x21b5],
  ['lArr', 0x21d0],
  ['uArr', 0x21d1],
  ['rArr', 0x21d2],
  ['dArr', 0x21d3],
  ['hArr', 0x21d4],
  ['forall', 0x2200],
  ['part', 0x2202],
  ['exist', 0x2203],
  ['empty', 0x2205],
  ['nabla', 0x2207],
  ['isin', 0x2208],
  ['notin', 0x2209],
  ['ni', 0x220b],
  ['prod', 0x220f],
  ['sum', 0x2211],
  ['minus', 0x2212],
  ['lowast', 0x2217],
  ['radic', 0x221a],
  ['prop', 0x221d],
  ['infin', 0x221e],
  ['ang', 0x2220],
  ['and', 0x2227],
  ['or', 0x2228],
  ['cap', 0x2229],
  ['cup', 0x222a],
  ['int', 0x222b],
  ['there4', 0x2234],
  ['sim', 0x223c],
  ['cong', 0x2245],
  ['asymp', 0x2248],
  ['ne', 0x2260],
  ['equiv', 0x2261],
  ['le', 0x2264],
  ['ge', 0x2265],
  ['sub', 0x2282],
  ['sup', 0x2283],
  ['nsub', 0x2284],
  ['sube', 0x2286],
  ['supe', 0x2287],
  ['oplus', 0x2295],
  ['otimes', 0x2297],
  ['perp', 0x22a5],
  ['sdot', 0x22c5],
  ['loz', 0x25ca],
  ['spades', 0x2660],
  ['clubs', 0x2663],
  ['hearts', 0x2665],
  ['diams', 0x2666],
  ['AMP', 0x0026],
  ['LT', 0x003c],
  ['GT', 0x003e],
  ['QUOT', 0x0022],
  ['COPY', 0x00a9],
  ['REG', 0x00ae],
];

const NAMED_MAP = new Map(NAMED.map(([name, code]) => [name, String.fromCodePoint(code)]));

/** HTML maps numeric references 0x80–0x9F to their Windows-1252 characters (`&#128;` → €). */
const WINDOWS_1252: ReadonlyMap<number, number> = new Map([
  [0x80, 0x20ac],
  [0x82, 0x201a],
  [0x83, 0x0192],
  [0x84, 0x201e],
  [0x85, 0x2026],
  [0x86, 0x2020],
  [0x87, 0x2021],
  [0x88, 0x02c6],
  [0x89, 0x2030],
  [0x8a, 0x0160],
  [0x8b, 0x2039],
  [0x8c, 0x0152],
  [0x8e, 0x017d],
  [0x91, 0x2018],
  [0x92, 0x2019],
  [0x93, 0x201c],
  [0x94, 0x201d],
  [0x95, 0x2022],
  [0x96, 0x2013],
  [0x97, 0x2014],
  [0x98, 0x02dc],
  [0x99, 0x2122],
  [0x9a, 0x0161],
  [0x9b, 0x203a],
  [0x9c, 0x0153],
  [0x9e, 0x017e],
  [0x9f, 0x0178],
]);

const REPLACEMENT = String.fromCodePoint(0xfffd);
const REFERENCE = /&(#[0-9]+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/g;

function decodeNumeric(body: string): string {
  const hex = body[1] === 'x' || body[1] === 'X';
  const digits = body.slice(hex ? 2 : 1);
  // Very long digit strings are out of range anyway; avoid parsing huge numbers.
  if (digits.replace(/^0+/, '').length > 7) return REPLACEMENT;
  const code = Number.parseInt(digits, hex ? 16 : 10);
  const mapped = WINDOWS_1252.get(code) ?? code;
  const valid = mapped > 0 && mapped <= 0x10ffff && (mapped < 0xd800 || mapped > 0xdfff);
  return valid ? String.fromCodePoint(mapped) : REPLACEMENT;
}

/** Decode character references and count how many were replaced. */
export function decodeEntitiesCounted(text: string): { text: string; count: number } {
  let count = 0;
  const decoded = text.replace(REFERENCE, (match, body: string) => {
    const value = body.startsWith('#') ? decodeNumeric(body) : NAMED_MAP.get(body);
    if (value === undefined) return match;
    count += 1;
    return value;
  });
  return { text: decoded, count };
}

/** Decode named (`&amp;`) and numeric (`&#169;`, `&#x1F600;`) character references. */
export function decodeEntities(text: string): string {
  return decodeEntitiesCounted(text).text;
}

export type EntityEncoding = 'minimal' | 'non-ascii';

const MINIMAL: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escape text for HTML. `minimal` escapes `& < > " '`; `non-ascii` also writes every character
 * outside printable ASCII as a hexadecimal reference (`é` → `&#xE9;`, emoji as one reference).
 */
export function encodeEntities(
  text: string,
  mode: EntityEncoding,
): { text: string; count: number } {
  let count = 0;
  let output = '';
  for (const character of text) {
    const minimal = MINIMAL[character];
    const code = character.codePointAt(0) ?? 0;
    if (minimal !== undefined) {
      output += minimal;
      count += 1;
    } else if (mode === 'non-ascii' && code > 0x7e) {
      output += `&#x${code.toString(16).toUpperCase()};`;
      count += 1;
    } else {
      output += character;
    }
  }
  return { text: output, count };
}

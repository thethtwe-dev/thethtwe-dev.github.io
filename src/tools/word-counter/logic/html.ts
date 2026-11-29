/**
 * Strip HTML to plain text with a small tokenizer: no DOM, no `innerHTML`, no `DOMParser`,
 * so nothing in the input is ever parsed as live HTML or executed.
 * - tags, comments, doctype and processing instructions are removed (quoted attribute values
 *   may contain `>`);
 * - `<script>`, `<style>`, `<template>`, `<noscript>` and `<head>` are removed with their contents;
 * - block-level tags and `<br>` become line breaks, so paragraphs and list items stay separate;
 * - character references (`&amp;`, `&#169;`, `&#x1F600;`, common named ones) are decoded;
 * - a `<` that doesn't start a tag (e.g. `a < b`) is kept as text.
 */

const RAW_TEXT_ELEMENTS = new Set(['script', 'style', 'template', 'noscript', 'head', 'title']);
const BLOCK_ELEMENTS = new Set(
  (
    'address article aside blockquote dd div dl dt figcaption figure footer form h1 h2 h3 h4 ' +
    'h5 h6 header hr li main nav ol p pre section table tbody td tfoot th thead tr ul'
  ).split(' '),
);

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  copy: '©',
  reg: '®',
  trade: '™',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  bull: '•',
  middot: '·',
  deg: '°',
  euro: '€',
  times: '×',
  divide: '÷',
};

/** Decode character references; unknown or malformed ones are left as written. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#\d+|#[xX][\da-fA-F]+|[a-zA-Z]+);/g, (match, body: string) => {
    if (body.startsWith('#')) {
      const hex = body[1] === 'x' || body[1] === 'X';
      const code = Number.parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
      const valid = code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff);
      return valid ? String.fromCodePoint(code) : '\uFFFD';
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

/** Index just past the `>` that closes the tag starting at `start`, honouring quotes; -1 if none. */
function tagEnd(html: string, start: number): number {
  let quote: string | null = null;
  for (let i = start + 1; i < html.length; i += 1) {
    const character = html[i];
    if (quote) {
      if (character === quote) quote = null;
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === '>') {
      return i + 1;
    }
  }
  return -1;
}

export interface StripResult {
  text: string;
  /** Tags, comments and declarations removed. */
  removed: number;
}

export function stripHtml(html: string): StripResult {
  let output = '';
  let removed = 0;
  let index = 0;

  const lineBreak = () => {
    if (output !== '' && !output.endsWith('\n')) output += '\n';
  };

  while (index < html.length) {
    const next = html.indexOf('<', index);
    if (next === -1) {
      output += decodeEntities(html.slice(index));
      break;
    }
    output += decodeEntities(html.slice(index, next));
    index = next;

    if (html.startsWith('<!--', index)) {
      const close = html.indexOf('-->', index + 4);
      index = close === -1 ? html.length : close + 3;
      removed += 1;
      continue;
    }
    if (html.startsWith('<![CDATA[', index)) {
      const close = html.indexOf(']]>', index + 9);
      output += html.slice(index + 9, close === -1 ? html.length : close);
      index = close === -1 ? html.length : close + 3;
      removed += 1;
      continue;
    }

    const match = /^<\/?([a-zA-Z][\w:-]*)|^<[!?]/.exec(html.slice(index, index + 64));
    const end = match ? tagEnd(html, index) : -1;
    if (!match || end === -1) {
      output += '<'; // not a tag: keep it as text
      index += 1;
      continue;
    }

    removed += 1;
    const name = match[1]?.toLowerCase();
    const closing = html[index + 1] === '/';
    index = end;
    if (name === undefined) continue; // <!doctype …>, <?xml …?>

    if (name === 'br') {
      output += '\n';
    } else if (BLOCK_ELEMENTS.has(name)) {
      lineBreak();
    } else if (
      !closing &&
      RAW_TEXT_ELEMENTS.has(name) &&
      !html.slice(index - 2, index).startsWith('/')
    ) {
      // Skip everything up to the matching close tag.
      const close = html.toLowerCase().indexOf(`</${name}`, index);
      if (close === -1) {
        index = html.length;
      } else {
        const after = tagEnd(html, close);
        index = after === -1 ? html.length : after;
        removed += 1;
      }
    }
  }

  const text = output
    .replace(/[^\S\n]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+|\n+$/g, '');
  return { text, removed };
}

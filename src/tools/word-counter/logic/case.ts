export type CaseStyle =
  'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab';

export const CASE_LABELS: Readonly<Record<CaseStyle, string>> = {
  upper: 'UPPERCASE',
  lower: 'lowercase',
  title: 'Title Case',
  sentence: 'Sentence case',
  camel: 'camelCase',
  pascal: 'PascalCase',
  snake: 'snake_case',
  kebab: 'kebab-case',
};

/** Short words kept lowercase in titles unless first or last (Chicago-style headline case). */
const MINOR_WORDS = new Set(
  'a an and as at but by for from in into nor of on or per so the to up via vs with yet'.split(' '),
);

const WORD = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu;

function capitalize(word: string): string {
  const [first = '', ...rest] = Array.from(word);
  return first.toLocaleUpperCase() + rest.join('').toLocaleLowerCase();
}

function titleLine(line: string): string {
  const matches = [...line.matchAll(WORD)];
  let result = '';
  let cursor = 0;
  matches.forEach((match, index) => {
    const word = match[0];
    const lower = word.toLocaleLowerCase();
    const edge = index === 0 || index === matches.length - 1;
    // A word right after ':' or '—' starts a subtitle, so it is capitalised too.
    const afterBreak = /[:—–]\s*$/.test(line.slice(0, match.index));
    result += line.slice(cursor, match.index);
    result += !edge && !afterBreak && MINOR_WORDS.has(lower) ? lower : capitalize(word);
    cursor = match.index + word.length;
  });
  return result + line.slice(cursor);
}

function sentenceCase(text: string): string {
  return (
    text
      .toLocaleLowerCase()
      // First letter of the text, of each line, and after . ! ? (and CJK/Burmese full stops).
      .replace(/(^|[.!?。！？။]\s+|\n\s*)(\p{Ll})/gu, (_, before: string, letter: string) => {
        return before + letter.toLocaleUpperCase();
      })
      // The English pronoun "I" (and I'm, I've, I'll, I'd).
      .replace(/(?<![\p{L}\p{N}])i(?=(?:['’](?:m|ve|ll|d))?(?![\p{L}\p{N}]))/gu, 'I')
  );
}

/**
 * Identifier words for one line: splits on non-alphanumerics and on case changes
 * (`XMLHttpRequest` → XML, Http, Request), drops apostrophes (`don't` → dont).
 */
export function identifierWords(line: string): string[] {
  return (
    line
      .replace(/['’]/g, '')
      .match(
        /\p{Lu}+(?=\p{Lu}\p{Ll})|\p{Lu}?\p{Ll}+[\p{Ll}\p{M}]*|\p{Lu}+|\p{N}+|[\p{L}\p{M}]+/gu,
      ) ?? []
  );
}

function identifier(line: string, style: 'camel' | 'pascal' | 'snake' | 'kebab'): string {
  const parts = identifierWords(line);
  if (parts.length === 0) return line.trim();
  switch (style) {
    case 'camel':
      return parts
        .map((part, index) => (index === 0 ? part.toLocaleLowerCase() : capitalize(part)))
        .join('');
    case 'pascal':
      return parts.map(capitalize).join('');
    case 'snake':
      return parts.map((part) => part.toLocaleLowerCase()).join('_');
    case 'kebab':
      return parts.map((part) => part.toLocaleLowerCase()).join('-');
  }
}

/**
 * Convert text to a case style. Programming styles (camel, Pascal, snake, kebab) treat each
 * line as one identifier, so a list of names converts line by line.
 */
export function convertCase(text: string, style: CaseStyle): string {
  switch (style) {
    case 'upper':
      return text.toLocaleUpperCase();
    case 'lower':
      return text.toLocaleLowerCase();
    case 'title':
      return text.split('\n').map(titleLine).join('\n');
    case 'sentence':
      return sentenceCase(text);
    default:
      return text
        .split('\n')
        .map((line) => {
          const carriage = line.endsWith('\r') ? '\r' : '';
          return identifier(carriage ? line.slice(0, -1) : line, style) + carriage;
        })
        .join('\n');
  }
}

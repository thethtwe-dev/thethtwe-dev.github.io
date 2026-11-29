/**
 * Strict RFC 8259 JSON parser producing a lossless AST.
 *
 * Why not just `JSON.parse`? (1) error positions: engines word errors differently and some
 * (Safari) give no position, while we need reliable line/column; (2) losslessness: numbers
 * keep their exact source text (no precision loss for big integers, and `1.0` stays
 * distinguishable from `1` for int/double inference), and strings keep their original escapes.
 * Validity is identical to `JSON.parse` (verified by differential tests), except nesting is
 * capped at MAX_DEPTH to keep recursion bounded.
 */

export type JsonNode =
  | { type: 'object'; entries: JsonEntry[] }
  | { type: 'array'; items: JsonNode[] }
  | { type: 'string'; value: string; raw: string }
  | { type: 'number'; raw: string }
  | { type: 'boolean'; value: boolean }
  | { type: 'null' };

export interface JsonEntry {
  key: string;
  /** Key exactly as written, including quotes and escapes. */
  rawKey: string;
  value: JsonNode;
}

export interface JsonSyntaxError {
  message: string;
  /** 0-based UTF-16 offset. */
  position: number;
  /** 1-based. */
  line: number;
  /** 1-based, in UTF-16 code units. */
  column: number;
}

export type ParseResult = { ok: true; value: JsonNode } | { ok: false; error: JsonSyntaxError };

export const MAX_DEPTH = 1000;

class ParseFailure extends Error {
  readonly position: number;

  constructor(message: string, position: number) {
    super(message);
    this.position = position;
  }
}

const NUMBER_PATTERN = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const HEX4_PATTERN = /^[0-9a-fA-F]{4}$/;

function describeChar(char: string | undefined): string {
  if (char === undefined) return 'end of input';
  const code = char.charCodeAt(0);
  if (code < 0x20 || code === 0x7f)
    return `control character U+${code.toString(16).toUpperCase().padStart(4, '0')}`;
  return `'${char}'`;
}

/** 1-based line and column for a 0-based offset (LF and CRLF line endings). */
export function locate(text: string, position: number): { line: number; column: number } {
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < position && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 0x0a) {
      line += 1;
      lineStart = i + 1;
    }
  }
  return { line, column: position - lineStart + 1 };
}

class Parser {
  private pos = 0;
  private readonly text: string;

  constructor(text: string) {
    this.text = text;
  }

  parse(): JsonNode {
    const value = this.parseValue(0);
    this.skipWhitespace();
    if (this.pos < this.text.length) {
      this.fail(`Unexpected ${describeChar(this.text[this.pos])} after the JSON value`);
    }
    return value;
  }

  private fail(message: string, position: number = this.pos): never {
    throw new ParseFailure(message, position);
  }

  private skipWhitespace() {
    const { text } = this;
    while (this.pos < text.length) {
      const code = text.charCodeAt(this.pos);
      if (code === 0x20 || code === 0x0a || code === 0x0d || code === 0x09) this.pos += 1;
      else break;
    }
  }

  private parseValue(depth: number): JsonNode {
    this.skipWhitespace();
    const char = this.text[this.pos];
    switch (char) {
      case '{':
        return this.parseObject(depth + 1);
      case '[':
        return this.parseArray(depth + 1);
      case '"': {
        const { value, raw } = this.parseString();
        return { type: 'string', value, raw };
      }
      case 't':
        return this.parseLiteral('true', { type: 'boolean', value: true });
      case 'f':
        return this.parseLiteral('false', { type: 'boolean', value: false });
      case 'n':
        return this.parseLiteral('null', { type: 'null' });
      case undefined:
        return this.fail('Unexpected end of input: expected a value');
      default:
        if (char === '-' || (char >= '0' && char <= '9')) return this.parseNumber();
        if (char === "'") return this.fail('Strings must use double quotes');
        return this.fail(`Unexpected ${describeChar(char)}: expected a value`);
    }
  }

  private checkDepth(depth: number) {
    if (depth > MAX_DEPTH) this.fail(`Nesting deeper than ${MAX_DEPTH} levels isn't supported`);
  }

  private parseObject(depth: number): JsonNode {
    this.checkDepth(depth);
    this.pos += 1; // {
    const entries: JsonEntry[] = [];
    this.skipWhitespace();
    if (this.text[this.pos] === '}') {
      this.pos += 1;
      return { type: 'object', entries };
    }
    for (;;) {
      this.skipWhitespace();
      const char = this.text[this.pos];
      if (char !== '"') {
        if (char === '}' && entries.length > 0) this.fail('Trailing comma before "}"');
        if (char === "'") this.fail('Property names must use double quotes');
        this.fail(`Expected a property name in double quotes, found ${describeChar(char)}`);
      }
      const { value: key, raw: rawKey } = this.parseString();
      this.skipWhitespace();
      if (this.text[this.pos] !== ':') {
        this.fail(`Expected ':' after property name, found ${describeChar(this.text[this.pos])}`);
      }
      this.pos += 1;
      entries.push({ key, rawKey, value: this.parseValue(depth) });
      this.skipWhitespace();
      const next = this.text[this.pos];
      if (next === ',') {
        this.pos += 1;
        continue;
      }
      if (next === '}') {
        this.pos += 1;
        return { type: 'object', entries };
      }
      this.fail(`Expected ',' or '}' after property value, found ${describeChar(next)}`);
    }
  }

  private parseArray(depth: number): JsonNode {
    this.checkDepth(depth);
    this.pos += 1; // [
    const items: JsonNode[] = [];
    this.skipWhitespace();
    if (this.text[this.pos] === ']') {
      this.pos += 1;
      return { type: 'array', items };
    }
    for (;;) {
      this.skipWhitespace();
      if (this.text[this.pos] === ']' && items.length > 0) this.fail('Trailing comma before "]"');
      items.push(this.parseValue(depth));
      this.skipWhitespace();
      const next = this.text[this.pos];
      if (next === ',') {
        this.pos += 1;
        continue;
      }
      if (next === ']') {
        this.pos += 1;
        return { type: 'array', items };
      }
      this.fail(`Expected ',' or ']' after array element, found ${describeChar(next)}`);
    }
  }

  private parseString(): { value: string; raw: string } {
    const { text } = this;
    const start = this.pos;
    this.pos += 1; // opening quote
    for (;;) {
      if (this.pos >= text.length) this.fail('Unterminated string', start);
      const code = text.charCodeAt(this.pos);
      if (code === 0x22) {
        this.pos += 1;
        break;
      }
      if (code === 0x5c) {
        const escape = text[this.pos + 1];
        if (escape === 'u') {
          if (!HEX4_PATTERN.test(text.slice(this.pos + 2, this.pos + 6))) {
            this.fail('Invalid \\u escape: expected 4 hex digits');
          }
          this.pos += 6;
        } else if (escape !== undefined && '"\\/bfnrt'.includes(escape)) {
          this.pos += 2;
        } else {
          this.fail(`Invalid escape sequence \\${escape ?? ''}`);
        }
        continue;
      }
      if (code < 0x20) {
        this.fail(
          code === 0x0a
            ? 'Unterminated string (line break inside a string)'
            : `Unescaped ${describeChar(text[this.pos])} in string`,
        );
      }
      this.pos += 1;
    }
    const raw = text.slice(start, this.pos);
    return { value: JSON.parse(raw) as string, raw };
  }

  private parseNumber(): JsonNode {
    NUMBER_PATTERN.lastIndex = this.pos;
    const match = NUMBER_PATTERN.exec(this.text);
    if (!match) this.fail('Invalid number');
    const raw = match[0];
    const next = this.text[this.pos + raw.length];
    if ((raw === '0' || raw === '-0') && next !== undefined && next >= '0' && next <= '9') {
      this.fail('Numbers cannot have leading zeros');
    }
    if (
      next === '.' ||
      next === 'e' ||
      next === 'E' ||
      (next !== undefined && next >= '0' && next <= '9')
    ) {
      this.fail('Invalid number', this.pos + raw.length);
    }
    this.pos += raw.length;
    return { type: 'number', raw };
  }

  private parseLiteral(word: 'true' | 'false' | 'null', node: JsonNode): JsonNode {
    if (!this.text.startsWith(word, this.pos)) {
      this.fail(`Unexpected ${describeChar(this.text[this.pos])}: expected a value`);
    }
    this.pos += word.length;
    return node;
  }
}

export function parseJson(text: string): ParseResult {
  try {
    return { ok: true, value: new Parser(text).parse() };
  } catch (error) {
    if (!(error instanceof ParseFailure)) throw error;
    return {
      ok: false,
      error: { message: error.message, position: error.position, ...locate(text, error.position) },
    };
  }
}

/** The offending line (windowed for long lines) and the caret offset within it. */
export function errorExcerpt(
  text: string,
  error: JsonSyntaxError,
  maxWidth = 72,
): { line: string; caret: number } {
  const lineStart = error.position - (error.column - 1);
  let lineEnd = text.indexOf('\n', lineStart);
  if (lineEnd === -1) lineEnd = text.length;
  const fullLine = text.slice(lineStart, lineEnd).replace(/\r$/, '').replace(/\t/g, ' ');
  const caret = error.column - 1;
  if (fullLine.length <= maxWidth) return { line: fullLine, caret };
  const start = Math.max(0, Math.min(caret - Math.floor(maxWidth / 2), fullLine.length - maxWidth));
  const prefix = start > 0 ? '…' : '';
  const suffix = start + maxWidth < fullLine.length ? '…' : '';
  return {
    line: prefix + fullLine.slice(start, start + maxWidth) + suffix,
    caret: caret - start + prefix.length,
  };
}

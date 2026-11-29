export type UrlMode = 'component' | 'full';

export type TextResult = { ok: true; text: string } | { ok: false; error: string };

/**
 * Percent-encode text. `component` (encodeURIComponent) escapes everything but unreserved
 * characters — for a single query value or path segment; `full` (encodeURI) keeps URL syntax
 * like `/ ? & = #`. With `plusForSpace` (component only) spaces become `+`, as in HTML forms
 * (application/x-www-form-urlencoded).
 */
export function encodeUrl(text: string, mode: UrlMode, plusForSpace: boolean): TextResult {
  try {
    const encoded = mode === 'component' ? encodeURIComponent(text) : encodeURI(text);
    return {
      ok: true,
      text: plusForSpace && mode === 'component' ? encoded.replace(/%20/g, '+') : encoded,
    };
  } catch {
    return {
      ok: false,
      error: 'The text contains a broken character (an unpaired surrogate) that cannot be encoded.',
    };
  }
}

const BAD_ESCAPE = /%(?![0-9a-fA-F]{2})/;
const ESCAPE_RUN = /(?:%[0-9a-fA-F]{2})+/g;

/** Explain why decoding failed: a bad `%` escape, or escaped bytes that aren't valid UTF-8. */
function decodeError(text: string): string {
  const bad = BAD_ESCAPE.exec(text);
  if (bad) {
    return `“%” at position ${String(bad.index + 1)} isn’t followed by two hex digits (write a literal % as %25).`;
  }
  for (const run of text.matchAll(ESCAPE_RUN)) {
    try {
      decodeURIComponent(run[0]);
    } catch {
      return `The bytes ${run[0].slice(0, 24)} at position ${String(run.index + 1)} aren’t valid UTF-8.`;
    }
  }
  return 'The text can’t be decoded.';
}

/**
 * Decode percent-encoding. `full` mode (decodeURI) leaves escapes for reserved characters such
 * as `%2F` and `%3F` encoded, as the browser does for whole URLs. `plusAsSpace` turns `+` into
 * spaces first (form-encoded query strings).
 */
export function decodeUrl(text: string, mode: UrlMode, plusAsSpace: boolean): TextResult {
  const input = plusAsSpace ? text.replace(/\+/g, ' ') : text;
  try {
    return { ok: true, text: mode === 'component' ? decodeURIComponent(input) : decodeURI(input) };
  } catch {
    return { ok: false, error: decodeError(input) };
  }
}

export interface QueryParam {
  key: string;
  value: string;
}

/**
 * The query parameters of a URL or bare query string (`https://x.test/?a=1`, `?a=1&b=2`,
 * `a=1&b=2`), decoded the way browsers do (`+` is a space, malformed escapes are kept).
 * Returns null when the text has no query.
 */
export function parseQueryParams(input: string): QueryParam[] | null {
  const text = input.trim();
  if (text === '') return null;
  const questionMark = text.indexOf('?');
  let query: string;
  if (questionMark !== -1) query = text.slice(questionMark + 1);
  else if (text.includes('=') && !/\s/.test(text)) query = text;
  else return null;
  query = query.split('#')[0] ?? '';
  if (query === '') return null;
  const params = Array.from(new URLSearchParams(query), ([key, value]) => ({ key, value }));
  return params.length > 0 ? params : null;
}

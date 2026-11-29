import { type Bytes, fromBase64Url, utf8Decode } from '@/utils/encoding';

export type JsonObject = Record<string, unknown>;
export type JwtSegment = 'header' | 'payload' | 'signature';

export type JwtError =
  | { code: 'empty' }
  | { code: 'jwe' }
  | { code: 'segments'; count: number }
  | { code: 'base64'; segment: JwtSegment }
  | { code: 'utf8'; segment: 'header' | 'payload' }
  | { code: 'json'; segment: 'header' | 'payload'; detail: string }
  | { code: 'not-object'; segment: 'header' | 'payload' };

export interface DecodedJwt {
  header: JsonObject;
  payload: JsonObject;
  signature: Bytes;
  /** `base64url(header) + "." + base64url(payload)` — the bytes the signature covers. */
  signingInput: string;
  segments: Readonly<Record<JwtSegment, string>>;
}

export type DecodeResult = { ok: true; jwt: DecodedJwt } | { ok: false; error: JwtError };

const SEGMENT_LABELS: Readonly<Record<JwtSegment, string>> = {
  header: 'header',
  payload: 'payload',
  signature: 'signature',
};

/** Strip a `Bearer ` prefix and all whitespace (tokens are often pasted across lines). */
export function normalizeToken(input: string): string {
  return input
    .trim()
    .replace(/^Bearer\s+/i, '')
    .replace(/\s+/g, '');
}

function decodeJsonSegment(
  text: string,
  segment: 'header' | 'payload',
): { ok: true; value: JsonObject } | { ok: false; error: JwtError } {
  let bytes: Bytes;
  try {
    bytes = fromBase64Url(text);
  } catch {
    return { ok: false, error: { code: 'base64', segment } };
  }
  let json: string;
  try {
    json = utf8Decode(bytes);
  } catch {
    return { ok: false, error: { code: 'utf8', segment } };
  }
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'unparseable';
    return { ok: false, error: { code: 'json', segment, detail } };
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, error: { code: 'not-object', segment } };
  }
  return { ok: true, value: value as JsonObject };
}

/**
 * Decode a compact JWS (`header.payload.signature`). Does not verify anything — it only
 * parses. The signature segment may be empty (unsecured `alg: none` tokens).
 */
export function decodeJwt(input: string): DecodeResult {
  const token = normalizeToken(input);
  if (token === '') return { ok: false, error: { code: 'empty' } };

  const parts = token.split('.');
  if (parts.length === 5) return { ok: false, error: { code: 'jwe' } };
  const [headerText, payloadText, signatureText] = parts;
  if (
    parts.length !== 3 ||
    headerText === undefined ||
    payloadText === undefined ||
    signatureText === undefined
  ) {
    return { ok: false, error: { code: 'segments', count: parts.length } };
  }

  const header = decodeJsonSegment(headerText, 'header');
  if (!header.ok) return header;
  const payload = decodeJsonSegment(payloadText, 'payload');
  if (!payload.ok) return payload;

  let signature: Bytes;
  try {
    signature = fromBase64Url(signatureText);
  } catch {
    return { ok: false, error: { code: 'base64', segment: 'signature' } };
  }

  return {
    ok: true,
    jwt: {
      header: header.value,
      payload: payload.value,
      signature,
      signingInput: `${headerText}.${payloadText}`,
      segments: { header: headerText, payload: payloadText, signature: signatureText },
    },
  };
}

/** Human-readable message for a decode error (`empty` has none). */
export function describeJwtError(error: JwtError): string {
  switch (error.code) {
    case 'empty':
      return '';
    case 'jwe':
      return 'This token has 5 segments, so it looks like an encrypted JWE. Only signed JWTs (JWS, 3 segments) can be decoded here.';
    case 'segments':
      return `A JWT has 3 dot-separated segments (header.payload.signature), but this has ${error.count}.`;
    case 'base64':
      return `The ${SEGMENT_LABELS[error.segment]} segment is not valid Base64URL.`;
    case 'utf8':
      return `The ${SEGMENT_LABELS[error.segment]} segment does not decode to UTF-8 text.`;
    case 'json':
      return `The ${SEGMENT_LABELS[error.segment]} is not valid JSON: ${error.detail}`;
    case 'not-object':
      return `The ${SEGMENT_LABELS[error.segment]} must be a JSON object.`;
  }
}

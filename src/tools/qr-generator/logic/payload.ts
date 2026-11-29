/** QR payload builders. Pure: no DOM, no randomness. */

export type PayloadMode = 'text' | 'wifi' | 'email' | 'phone';

export type WifiEncryption = 'WPA' | 'WEP' | 'nopass';

export interface WifiInput {
  ssid: string;
  password: string;
  encryption: WifiEncryption;
  hidden: boolean;
}

export interface EmailInput {
  to: string;
  subject: string;
  body: string;
}

export interface PhoneInput {
  kind: 'tel' | 'sms';
  number: string;
  message: string;
}

/**
 * Validation outcome: an error blocks generation, a warning is advisory. An empty required
 * field yields no payload and no error (nothing to complain about before the user types).
 */
export interface PayloadCheck {
  payload: string | null;
  error: string | null;
  warning: string | null;
}

const EMPTY: PayloadCheck = { payload: null, error: null, warning: null };

const WIFI_SPECIAL: ReadonlySet<string> = new Set(['\\', ';', ',', ':', '"']);

/**
 * Escape a value for the `WIFI:` format (ZXing / Wi-Fi Alliance convention): backslash,
 * semicolon, comma, colon and double quote are prefixed with a backslash.
 */
export function escapeWifiValue(value: string): string {
  return Array.from(value, (char) => (WIFI_SPECIAL.has(char) ? `\\${char}` : char)).join('');
}

/** `WIFI:T:WPA;S:<ssid>;P:<password>;H:true;;` */
export function buildWifiPayload(input: WifiInput): string {
  const parts = [`T:${input.encryption}`, `S:${escapeWifiValue(input.ssid)}`];
  if (input.encryption !== 'nopass') parts.push(`P:${escapeWifiValue(input.password)}`);
  if (input.hidden) parts.push('H:true');
  return `WIFI:${parts.join(';')};;`;
}

const utf8Length = (value: string) => new TextEncoder().encode(value).length;

export function checkWifi(input: WifiInput): PayloadCheck {
  if (input.ssid === '') return EMPTY;
  let warning: string | null = null;
  if (utf8Length(input.ssid) > 32)
    warning = 'SSIDs are at most 32 bytes — devices may not find this network.';
  if (input.encryption === 'WPA' && (input.password.length < 8 || input.password.length > 63)) {
    warning = 'WPA/WPA2 passphrases are 8–63 characters.';
  }
  if (input.encryption === 'WEP' && ![5, 10, 13, 26].includes(input.password.length)) {
    warning = 'WEP keys are 5 or 13 characters (or 10 or 26 hex digits).';
  }
  return { payload: buildWifiPayload(input), error: null, warning };
}

/** Percent-encode an address list for a `mailto:` URI, keeping `@` and `,` readable. */
function encodeAddresses(to: string): string {
  return to
    .split(',')
    .map((address) => encodeURIComponent(address.trim()).replace(/%40/g, '@'))
    .filter(Boolean)
    .join(',');
}

/** RFC 6068 `mailto:` URI. */
export function buildEmailPayload(input: EmailInput): string {
  const query = [
    input.subject && `subject=${encodeURIComponent(input.subject)}`,
    input.body && `body=${encodeURIComponent(input.body)}`,
  ]
    .filter(Boolean)
    .join('&');
  return `mailto:${encodeAddresses(input.to)}${query ? `?${query}` : ''}`;
}

const EMAIL_PATTERN = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;

export function checkEmail(input: EmailInput): PayloadCheck {
  const addresses = input.to
    .split(',')
    .map((address) => address.trim())
    .filter(Boolean);
  if (addresses.length === 0) return EMPTY;
  const invalid = addresses.find((address) => !EMAIL_PATTERN.test(address));
  if (invalid !== undefined)
    return {
      payload: null,
      error: `“${invalid}” doesn’t look like an email address.`,
      warning: null,
    };
  return { payload: buildEmailPayload(input), error: null, warning: null };
}

/** Strip visual separators: `+1 (555) 010-9999` → `+15550109999`. */
export function normalizePhoneNumber(raw: string): string {
  return raw.trim().replace(/[\s().-]/g, '');
}

/** `tel:` (RFC 3966) or `sms:` with optional body (RFC 5724). */
export function buildPhonePayload(input: PhoneInput): string {
  const number = normalizePhoneNumber(input.number);
  if (input.kind === 'tel') return `tel:${number}`;
  return `sms:${number}${input.message ? `?body=${encodeURIComponent(input.message)}` : ''}`;
}

export function checkPhone(input: PhoneInput): PayloadCheck {
  const number = normalizePhoneNumber(input.number);
  if (number === '') return EMPTY;
  if (!/^\+?[0-9*#]+$/.test(number)) {
    return {
      payload: null,
      error: 'Use digits, an optional leading +, and * or #.',
      warning: null,
    };
  }
  return { payload: buildPhonePayload(input), error: null, warning: null };
}

export function checkText(text: string): PayloadCheck {
  if (text === '') return EMPTY;
  const warning = /^(www\.|[a-z0-9-]+\.[a-z]{2,}(\/|$))/i.test(text.trim())
    ? 'Add https:// so phones open this as a link.'
    : null;
  return { payload: text, error: null, warning };
}

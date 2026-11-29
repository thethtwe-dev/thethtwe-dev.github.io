export interface RegexPreset {
  id: string;
  label: string;
  pattern: string;
  flags: string;
  /** Test string showing matches and near-misses. */
  sample: string;
  replacement?: string;
}

/** Common patterns. `String.raw` keeps backslashes literal. */
export const PRESETS: readonly RegexPreset[] = [
  {
    id: 'email',
    label: 'Email',
    pattern: String.raw`[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}`,
    flags: 'g',
    sample: 'Contact ada@example.com or grace.hopper+navy@mail.us.mil — not "user@localhost".',
  },
  {
    id: 'url',
    label: 'URL',
    pattern: String.raw`https?:\/\/[^\s/$.?#][^\s]*`,
    flags: 'gi',
    sample:
      'Docs at https://developer.mozilla.org/en-US/docs/Web and HTTP://example.com/a?b=1#c — not ftp://files.example.com.',
  },
  {
    id: 'ipv4',
    label: 'IPv4',
    pattern: String.raw`\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b`,
    flags: 'g',
    sample: 'Gateway 192.168.1.1, DNS 8.8.8.8 and 10.0.0.255 — invalid: 256.1.1.1 and 1.2.3',
  },
  {
    id: 'uuid',
    label: 'UUID',
    pattern: String.raw`\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b`,
    flags: 'gi',
    sample:
      'v4 3f2504e0-4f89-41d3-9a0c-0305e82c3301, v7 01893F2B-7C4A-7D2E-8B1A-5C6D7E8F9A0B, bad 3f2504e0-4f89-01d3-9a0c-0305e82c3301',
  },
  {
    id: 'semver',
    label: 'SemVer',
    // semver.org's official pattern, with named groups.
    pattern: String.raw`^(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*)(?:-(?<prerelease>(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+(?<buildmetadata>[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$`,
    flags: 'gm',
    sample: '1.0.0\n2.10.3-beta.1+build.5\n0.0.1-alpha\n1.2\nv1.2.3\n01.2.3',
  },
  {
    id: 'iso-date',
    label: 'ISO Date',
    pattern: String.raw`\b(?<year>\d{4})-(?<month>0[1-9]|1[0-2])-(?<day>0[1-9]|[12]\d|3[01])\b`,
    flags: 'g',
    sample: 'Released 2026-11-29, patched 2026-12-01; not 2026-13-40.',
    replacement: '$<day>/$<month>/$<year>',
  },
  {
    id: 'hex-color',
    label: 'Hex Color',
    pattern: String.raw`#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b`,
    flags: 'g',
    sample: 'Brand #10b981, text #fff, overlay #00000080 — not #12345 or #ggg.',
  },
];

/** Initial "Load sample": named groups plus a replacement that uses them. */
export const SAMPLE = {
  pattern: String.raw`(?<user>[\w.+-]+)@(?<domain>[\w-]+(?:\.[\w-]+)+)`,
  flags: 'g',
  input:
    'Ping ada@example.com, grace.hopper@navy.mil and linus@kernel.org.\nIgnore @mentions and user@ alone.',
  replacement: '$<user> at $<domain>',
} as const;

# Pyidaungsu (Myanmar script)

Self-hosted font for Myanmar text (`@font-face` in `src/index.css`, limited by `unicode-range`
to the Myanmar blocks U+1000–109F, U+A9E0–A9FF and U+AA60–AA7F, so Latin text stays in Ubuntu
and the monospace stack).

## Source

|           |                                                                                                                        |
| --------- | ---------------------------------------------------------------------------------------------------------------------- |
| Font      | Pyidaungsu 1.8.3 — name table: `Version 1.083; ttfautohint (v1.8.2)`                                                   |
| Copyright | Copyright (c) 2016 by MCF. All rights reserved. (MCF: Myanmar Computer Federation; designer Sun Tun)                   |
| Licence   | SIL Open Font License 1.1 (name table IDs 13/14) — full text in [OFL.txt](OFL.txt). No Reserved Font Name is declared. |
| Embedding | `OS/2.fsType = 0` (installable)                                                                                        |
| Coverage  | Myanmar 160/160, Myanmar Extended-A 32/32, Extended-B 31/32, plus Latin (unused here)                                  |

Source files and SHA-256:

| File                           | Size      | SHA-256                                                            |
| ------------------------------ | --------- | ------------------------------------------------------------------ |
| `Pyidaungsu-1.8.3_Regular.ttf` | 205,844 B | `b1423fd20293fbf9e33da647c7641dc72dcf40653b211e57d8fe482d8d74691d` |
| `Pyidaungsu-1.8.3_Bold.ttf`    | 254,392 B | `c41d39eb2efd93870806f65c16621117a0486671144c486e51f616d802b12c82` |

## Files here

| File                             | Size     | SHA-256                                                            |
| -------------------------------- | -------- | ------------------------------------------------------------------ |
| `Pyidaungsu-1.8.3_Regular.woff2` | 73,292 B | `20b78cb91a489516d4fa198e470a19e9b781da3682018e451ed046de7cb5f8d1` |
| `Pyidaungsu-1.8.3_Bold.woff2`    | 97,212 B | `6d2f314bafbe6adc67ebff74364ea1de01dc756dc93ef8e4066b239a99d14051` |

Converted with fontTools 4.63.0 (+ brotli), no subsetting or other changes:

```sh
python3 -c "from fontTools.ttLib.woff2 import compress; compress('Pyidaungsu-1.8.3_Regular.ttf', 'Pyidaungsu-1.8.3_Regular.woff2')"
```

Checked by decompressing back to TrueType: every table other than `glyf`/`loca`/`head`/`hmtx`
(re-encoded by the WOFF2 transform) is byte-identical, and all 519 glyph outlines and advance
widths match.

Vite emits both files to `dist/assets/` (hashed), and the service worker pre-caches every
`.woff2`, so Burmese renders in Pyidaungsu offline too. `local()` is deliberately not used: it
would pick up whatever version a visitor has installed and can be used for fingerprinting.

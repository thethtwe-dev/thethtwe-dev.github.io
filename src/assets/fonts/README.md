# Pyidaungsu (Myanmar script)

Self-hosted font for Myanmar text (`@font-face` in `src/index.css`, limited by `unicode-range`
to the Myanmar blocks U+1000–109F, U+A9E0–A9FF and U+AA60–AA7F, so Latin text stays in Ubuntu
and the monospace stack).

## Source

|           |                                                                                                                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Font      | Pyidaungsu 2.5.3 — name table: `Version 2.053; ttfautohint (v1.8.2)`                                                                                                                         |
| Release   | MCF's [mcfnlp/Pyidaungsu](https://github.com/mcfnlp/Pyidaungsu), `Pyidaungsu2.5.3/Release/Pyidaungsu-2.5.3_Regular.ttf` and `_Bold.ttf`                                                      |
| Copyright | Copyright (c) 2014 (Regular) / 2016 (Bold) by MCF. All rights reserved. (MCF: Myanmar Computer Federation; designer Sun Tun)                                                                 |
| Licence   | SIL Open Font License 1.1 (name table IDs 13/14) — full text and notices in [OFL.txt](OFL.txt). The licence file's Reserved Font Name is "Myanmar Yinmar"; these files are named Pyidaungsu. |
| Embedding | `OS/2.fsType = 0` (installable)                                                                                                                                                              |
| Coverage  | Myanmar 160/160, Myanmar Extended-A 32/32, Extended-B 31/32, ZWSP/ZWNJ/ZWJ, dotted circle, plus Latin (unused here)                                                                          |
| Shaping   | Standard OpenType Myanmar (`mym2`: `pres`, `abvs`, `blws`, `psts`, `rphf`, `pref`, `pstf`, `blwf`; GPOS `mark`)                                                                              |

Why 2.5.3 rather than 1.8.3: 1.8.3 shapes Myanmar only through the optional `liga`/`clig`
features under the old `mymr` tag, and browsers switch optional ligatures off wherever
`letter-spacing` is non-zero, so Burmese in tracked headings came out unshaped. 2.5.3's `mym2`
features are required shaping features that browsers always apply.

Source files (SHA-256):

| File                           | Size      | SHA-256                                                            |
| ------------------------------ | --------- | ------------------------------------------------------------------ |
| `Pyidaungsu-2.5.3_Regular.ttf` | 189,468 B | `df7106c15da76f6a24c10821b43da51f54961f6bc6791fb1fcf21c6c60bb2e10` |
| `Pyidaungsu-2.5.3_Bold.ttf`    | 234,480 B | `6fd7f1d3f70c5cb9f663d46d7a940e18c2e9247acbed70ac8612239621586d8b` |

## Files here

| File                             | Size      | SHA-256                                                            |
| -------------------------------- | --------- | ------------------------------------------------------------------ |
| `Pyidaungsu-2.5.3_Regular.woff2` | 77,752 B  | `55408a06a96c763eaf6ea13feae8d7351533fef1855d7b7949ba603d73e83f42` |
| `Pyidaungsu-2.5.3_Bold.woff2`    | 108,420 B | `cb2202a61d5424b00016e230aa00a8b0746481c26fa499ab1e6ce576eb49959b` |

Converted with fontTools 4.63.0 (+ brotli), no subsetting or other changes:

```sh
python3 -c "from fontTools.ttLib.woff2 import compress; compress('Pyidaungsu-2.5.3_Regular.ttf', 'Pyidaungsu-2.5.3_Regular.woff2')"
```

Checked by decompressing back to TrueType: every table other than `glyf`/`loca`/`head`/`hmtx`
(re-encoded by the WOFF2 transform) is byte-identical, and all 610 glyph outlines and advance
widths match.

Vite emits both files to `dist/assets/` (hashed), and the service worker pre-caches every
`.woff2`, so Burmese renders in Pyidaungsu offline too. `local()` is deliberately not used: it
would pick up whatever version a visitor has installed and can be used for fingerprinting.

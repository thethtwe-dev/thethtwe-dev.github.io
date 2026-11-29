# Vendored: myanmar-tools 1.2.0 (Apache-2.0)

Zawgyi detection and Zawgyi ↔ Unicode conversion from Google's
[myanmar-tools](https://github.com/google/myanmar-tools), the library used by Android and
Facebook for Myanmar text. The rules are generated from ICU's `my-t-my-s0-zawgyi` transliterator.

The npm package `myanmar-tools@1.2.0` cannot be used as a dependency: it was published without
its compiled `build_node/` output, so `require('myanmar-tools')` fails. The code is vendored here.

| File                      | Source (myanmar-tools 1.2.0)       | Change                                     |
| ------------------------- | ---------------------------------- | ------------------------------------------ |
| `rules.ts`                | `resources/{Z2U,U2Z,ZNorm}.js`     | Rule tables as TypeScript data (generated) |
| `model.ts`                | `resources/zawgyiUnicodeModel.dat` | Base64-encoded (generated)                 |
| `converter.ts`            | `src/zawgyi_converter.ts`          | Strict TS port + per-phase prefilter       |
| `detector.ts`             | `src/zawgyi_detector.ts`           | Strict TS port, Float32Array model         |
| `testdata/*-pairs.json`   | `spec/zawgyi_converter_spec.js`    | Inline test pairs extracted to JSON        |
| `testdata/*.txt`, `*.tsv` | `resources/`                       | Unchanged upstream corpora                 |

Patterns and replacements are byte-for-byte the upstream ones (non-ASCII characters are written
as `\uXXXX` escapes so the source has no invisible characters). `vendor.test.ts` runs the
upstream test suites (inline pairs, government-text and UDHR corpora, detector compatibility
table) against this port, so any drift from upstream behaviour fails `npm run check`.

To regenerate `rules.ts` / `model.ts`: load each upstream `resources/*.js` rule file, read every
rule's `p.source` (minus the leading `^`), `s`, `matchOnStart` (flag 1) and `revisit` (flag 2),
and write them as `[pattern, replacement, flags]` tuples; Base64-encode the `.dat` model.

Licence: see [`LICENSE`](./LICENSE) (Apache License 2.0, Copyright 2017 Google LLC).

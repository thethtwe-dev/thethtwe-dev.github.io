# ThetHtwe Tools

Fast, privacy-first web tools that run entirely in your browser — for everyday tasks and
development.

**Live:** <https://thethtwe-dev.github.io>

- **100% client-side.** No backend, no accounts, no analytics, no tracking. Files and text are
  processed on your device and never uploaded.
- **Locked down by design.** A strict Content-Security-Policy (`connect-src 'self'`, no inline
  scripts or styles, no third-party scripts, fonts or CDNs) enforces the "nothing leaves your
  browser" promise, not just a policy page.
- **Installable and offline.** Add it to your Dock, desktop or home screen; tools you have opened
  keep working without a connection.
- **Burmese-friendly.** Myanmar text is set in self-hosted Pyidaungsu, the calculators,
  converters and Invoice Maker accept Myanmar digits (၀–၉), and several tools are built for
  Myanmar use (Zawgyi ↔ Unicode, gold weights, MMK invoices).

## Tools

18 tools in 8 categories:

| Category      | Tool                                                                                | What it does                                                                                             |
| ------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Generators    | [Secret Generator](https://thethtwe-dev.github.io/tools/secret-generator)           | Cryptographically secure passwords, passphrases, API keys and tokens (Web Crypto)                        |
| Generators    | [QR Code Generator](https://thethtwe-dev.github.io/tools/qr-generator)              | QR codes for links, text, Wi-Fi, email and phone/SMS; export SVG or PNG                                  |
| Security      | [Hash & HMAC Studio](https://thethtwe-dev.github.io/tools/hash-generator)           | SHA-256/384/512 and SHA-1 checksums for text or files, plus HMAC signing and verification                |
| Encoding      | [JWT Inspector](https://thethtwe-dev.github.io/tools/jwt-inspector)                 | Decode JSON Web Tokens, check expiry claims and verify HS256/384/512 signatures locally                  |
| Encoding      | [Base64 & URL Encoder](https://thethtwe-dev.github.io/tools/base64-encoder)         | Base64, Base64URL and data URIs (text or files), URL percent-encoding and HTML entities                  |
| Formatting    | [JSON Studio](https://thethtwe-dev.github.io/tools/json-studio)                     | Validate, format, minify and sort JSON; generate Dart (Flutter) or TypeScript models                     |
| Converters    | [Timestamp Converter](https://thethtwe-dev.github.io/tools/timestamp-converter)     | Unix timestamps and dates across formats and time zones; diff two instants                               |
| Converters    | [Zawgyi ↔ Unicode](https://thethtwe-dev.github.io/tools/zawgyi-unicode)             | Detect and convert Burmese text and subtitle files with ICU-based rules                                  |
| Converters    | [Unit, Gold & Area Converter](https://thethtwe-dev.github.io/tools/unit-converter)  | Myanmar gold weights (ကျပ်/ပဲ/ရွေး) and prices, land area and plot sizes, length, weight, temperature, data |
| Converters    | [Color Tools](https://thethtwe-dev.github.io/tools/color-tools)                     | HEX, RGB, HSL, OKLCH and Flutter colours, OKLCH shade scales and harmonies, WCAG contrast                |
| Text          | [Text Diff](https://thethtwe-dev.github.io/tools/text-diff)                         | Line-by-line diff with word-level highlights; export a unified `.patch`                                  |
| Text          | [Regex Tester](https://thethtwe-dev.github.io/tools/regex-tester)                   | JavaScript regular expressions with live highlights, capture groups and replace (sandboxed in a worker)  |
| Text          | [Word Counter & Text Cleaner](https://thethtwe-dev.github.io/tools/word-counter)    | Words, characters and reading time; trim, dedupe, sort, strip HTML or change case                        |
| Text          | [Notepad](https://thethtwe-dev.github.io/tools/notepad)                             | Plain-text tabs, find & replace, real file open/save; notes auto-save in this browser only               |
| Files & Media | [Image Optimizer](https://thethtwe-dev.github.io/tools/image-optimizer)             | Compress, resize and convert to WebP, JPEG or PNG; strip EXIF / GPS metadata                             |
| Files & Media | [PDF Studio](https://thethtwe-dev.github.io/tools/pdf-studio)                       | Merge PDFs, extract, remove or rotate pages, and turn images into a PDF                                  |
| Files & Media | [Invoice Maker](https://thethtwe-dev.github.io/tools/invoice-maker)                 | Invoices, receipts and quotations with exact totals in MMK, USD and more; print or save as PDF           |
| Calculators   | [Percentage Calculator](https://thethtwe-dev.github.io/tools/percentage-calculator) | Percent of, ratios, increase/decrease, tax or discount and reverse percentages — exact, with formulas    |

## Install as an app

The site is a Progressive Web App with no extra framework: a manifest, icons and a small
service worker generated at build time.

- **Chrome / Edge (desktop):** the install icon in the address bar, or ⋮ → Cast, save and
  share → Install page as app.
- **Safari (macOS):** File → Add to Dock. **iPhone / iPad:** Share → Add to Home Screen.
- **Android:** ⋮ → Add to Home screen / Install app.

Offline, the app shell and every tool you have already opened work as usual; a tool never opened
on that device shows a short "You're offline" message instead.

## Privacy notes

- Nothing you type or open is sent anywhere — there is no server to send it to, and the CSP
  blocks requests to other origins.
- Randomness comes from the Web Crypto API (`crypto.getRandomValues`); hashing and HMAC use
  `crypto.subtle`.
- The only things stored on your device are the theme preference and, in **Notepad**, the notes
  you write (auto-saved to `localStorage`). Notepad's auto-save can be switched off, and "Clear
  saved notes" wipes them. Don't keep passwords or other secrets in it.

## Tech stack

Vite · React 19 · TypeScript (strict) · Tailwind CSS v4 · React Router · Vitest + Testing
Library · ESLint (type-aware) · Prettier. Runtime libraries are kept to a minimum: `uqr` (QR
encoding) and `pdf-lib` (PDF Studio, lazy-loaded), plus `lucide-react` icons and
self-hosted fonts.

## Development

Requires Node.js 22 or newer (`.nvmrc` pins the version CI uses).

```sh
npm ci
npm run dev        # dev server with hot reload
npm run check      # typecheck → lint → format check → tests → production build
npm run preview    # serve the production build (real CSP + service worker)
```

| Command             | What it does                                           |
| ------------------- | ------------------------------------------------------ |
| `npm run dev`       | Vite dev server with HMR                               |
| `npm run build`     | Production build to `dist/` (CSP, `404.html`, `sw.js`) |
| `npm run preview`   | Serve the production build locally                     |
| `npm run typecheck` | `tsc -b`                                               |
| `npm run lint`      | ESLint, `--max-warnings 0`                             |
| `npm run format`    | Prettier (also sorts Tailwind classes)                 |
| `npm run test`      | Vitest once (`npm run test:watch` to watch)            |
| `npm run check`     | Everything CI runs; must pass before every commit      |

Each tool lives in its own folder under `src/tools/<slug>/` (pure logic in `logic/` with unit
tests, UI on top) and is registered in `src/tools/registry.ts`, which gives it a route, a home
page card and search. [`CLAUDE.md`](CLAUDE.md) is the full project guide: architecture, security
rules, coding standards, design principles and a step-by-step "adding a new tool" checklist.

## Deployment

Every push to `main` runs `npm run check` in GitHub Actions and deploys `dist/` to GitHub Pages
(`.github/workflows/deploy.yml`). Deep links such as `/tools/notepad` work through a `404.html`
copy of the app shell.

## Third-party licences

| Component                                                                                                                                                                             | Licence                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| React, React DOM, React Router, clsx, tailwind-merge                                                                                                                                  | MIT                       |
| [uqr](https://github.com/unjs/uqr) (QR encoding)                                                                                                                                      | MIT                       |
| [pdf-lib](https://github.com/Hopding/pdf-lib) (PDF Studio)                                                                                                                            | MIT                       |
| [Lucide](https://lucide.dev) icons (`lucide-react`)                                                                                                                                   | ISC                       |
| Ubuntu font (`@fontsource/ubuntu`)                                                                                                                                                    | Ubuntu Font Licence 1.0   |
| Pyidaungsu 2.5.3 font by MCF — [`src/assets/fonts/`](src/assets/fonts/)                                                                                                               | SIL Open Font License 1.1 |
| Google [myanmar-tools](https://github.com/google/myanmar-tools) 1.2.0, vendored in [`src/tools/zawgyi-unicode/vendor/myanmar-tools/`](src/tools/zawgyi-unicode/vendor/myanmar-tools/) | Apache-2.0                |

Vendored code and fonts keep their licence texts alongside the files, and the production build
preserves licence comments.

# ThetHtwe Tools — Project Guide

Privacy-first, 100% client-side tools hub (developer and everyday tools), deployed as a static site to GitHub Pages
at <https://thethtwe-dev.github.io> (user site, served from `/`).

Read this file before changing anything. Rules marked **MUST** are enforced in review; several
are also enforced by lint, tests or the CSP.

## Commands

| Command                | What it does                                                                                       |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| `npm run dev`          | Vite dev server with HMR                                                                           |
| `npm run build`        | Production build to `dist/` (also writes `dist/404.html` + CSP meta)                               |
| `npm run preview`      | Serve the production build locally                                                                 |
| `npm run typecheck`    | `tsc -b` across app + node configs                                                                 |
| `npm run lint`         | ESLint, type-aware, `--max-warnings 0`                                                             |
| `npm run format`       | Prettier write (also sorts Tailwind classes)                                                       |
| `npm run format:check` | Prettier check                                                                                     |
| `npm run test`         | Vitest (jsdom) once; `npm run test:watch` for watch mode                                           |
| `npm run check`        | typecheck → lint → format:check → test → build. **MUST pass before every commit.** CI runs it too. |

## Stack

Vite 8 · React 19 · TypeScript 6 (`strict`, `noUncheckedIndexedAccess`) · Tailwind CSS v4
(CSS-first config in `src/index.css`) · `react-router-dom` v7 (data router) · `lucide-react` ·
ESLint 10 flat config (`typescript-eslint` strict-type-checked, React Hooks, React Refresh) ·
Prettier (+ Tailwind class sorting) · Vitest + Testing Library · self-hosted Ubuntu font
(`@fontsource/ubuntu`) and Pyidaungsu for Myanmar (vendored WOFF2, `src/assets/fonts/`) ·
tool libraries: `uqr` (QR encoding; zero dependencies, MIT) and `pdf-lib` (PDF Studio; MIT). Tool libraries MUST only be imported from that tool's code, and a
heavy one belongs behind a dynamic `import()` (see `pdf-studio/loadEngine.ts`) so it is its own
lazy chunk. pdf-lib has had no release since 2021: it is stable, but re-evaluate (e.g. a
maintained fork) if a bug or security issue appears.

> `typescript` is pinned to `~6.0` because `typescript-eslint` does not yet support TS 7.

## Architecture

```
.github/workflows/deploy.yml   CI: npm ci → npm run check → deploy to GitHub Pages
public/
  favicon.svg
  theme-init.js                Pre-paint theme script (classic script; keep in sync with src/app/theme.ts)
  manifest.webmanifest         PWA manifest (name, colours, icons, Notepad shortcut)
  icon-192.png, icon-512.png   PWA icons (PNG renders of favicon.svg)
  icon-maskable-512.png        Maskable icon: full-bleed background, glyph inside the safe zone
  apple-touch-icon.png         180×180 home-screen icon for iOS
src/
  main.tsx                     Entry: mounts <App/>, imports index.css
  index.css                    Tailwind import, design tokens (light + .dark), base styles
  app/
    App.tsx                    Providers + router
    Router.tsx                 Data router; builds /tools/<slug> routes from the registry (React.lazy)
    ThemeProvider.tsx          dark | light | system; default dark; persisted in localStorage
    theme.ts                   Theme types, context, useTheme()
    search.ts                  "Focus search" navigation state shared by header + home page
    serviceWorker.ts           Registers /sw.js (production only) for install + offline use
  components/
    layout/                    App chrome: AppLayout, ToolLayout, ThemeToggle, PrivacyBadge
    ui/                        Reusable, accessible primitives (Button, Card, Badge, CopyButton,
                               Tabs [keeps inactive panels mounted], Toggle, Slider, TextField,
                               TextArea, SecretField [masked + reveal], OptionGroup [radio
                               segmented control], SelectField [labelled native select], Alert, CodeBlock, DropZone [drag-and-drop +
                               keyboard file picker], GitHubIcon, buttonVariants,
                               fieldStyles [shared field classes + SENSITIVE_FIELD_PROPS])
  config/site.ts               Site metadata (name, tagline, URLs)
  hooks/                       Cross-cutting React hooks (useDocumentTitle, useAsync, useNow,
                               useRevokeObjectUrls, useOnline)
  pages/                       HomePage, NotFoundPage, ErrorPage (route error boundary)
  test/setup.ts                Vitest setup (jest-dom matchers, matchMedia mock, cleanup)
  tools/
    types.ts                   ToolDefinition, ToolCategory, ToolCategoryMeta, ToolStatus
    categories.ts              Category metadata (display order = object order)
    registry.ts                toolRegistry[] + getToolBySlug / getToolsByCategory / searchTools /
                               countToolsByCategory / validateRegistry
    <slug>/                    One folder per tool (see "Adding a new tool")
    secret-generator/          Tool #1 — passwords, passphrases, API keys, tokens (reference
                               implementation of the tool structure below)
  utils/                       Helpers: cn.ts (clsx + tailwind-merge), clipboard.ts (text + PNG),
                               dom.ts (isTextEntryTarget for single-key shortcuts),
                               encoding.ts (UTF-8 / hex / Base64 / Base64URL, strict decoders,
                               tryDecodeBytes), format.ts (formatBytes), download.ts (Blob downloads),
                               files.ts (safe download names, file type checks),
                               rational.ts (exact BigInt decimals for money and units),
                               entities.ts (HTML character references, no DOM parsing),
                               segment.ts (Unicode words / graphemes / sentences via Intl.Segmenter),
                               color.ts (hex parsing, WCAG luminance and contrast),
                               time.ts (formatRelative)
```

### Data flow

`src/tools/registry.ts` is the **single source of truth**. Registering a tool there
automatically gives it a route (`/tools/<slug>`), a card on the home page, search and category
filtering. Nothing else needs editing.

Each tool route renders `<ToolLayout tool={…}>` (breadcrumb, title, description, privacy badge,
`<Suspense>`) around the tool's lazily loaded component, so every tool is its own JS chunk.

### Dependency direction (MUST)

```
pages, app  →  components/layout  →  components/ui  →  utils
tools/<slug> →  components/ui, utils, hooks
```

- `components/ui` MUST NOT import from `tools/`, `pages/`, `app/` or `components/layout`.
- A tool MUST NOT import from another tool. Shared logic moves to `src/utils/` (pure) or
  `src/components/ui/` (UI) once a second tool needs it — not before.
- `utils/` is framework-free TypeScript (`clipboard.ts` and `dom.ts` wrap browser APIs).
- Inside a tool, `logic/` MUST NOT import React or anything from `components/`.

### GitHub Pages specifics

- `base: '/'` (user site). Deep links work because the build copies `index.html` → `404.html`
  (Vite plugin in `vite.config.ts`); React Router then resolves the route client-side.
- Deployment is the official Pages Actions flow. Repo **Settings → Pages → Source** must be
  **GitHub Actions**.

### PWA (installable, works offline)

Zero-dependency — no Workbox or PWA plugin.

- `public/manifest.webmanifest` + icons, linked from `index.html` (with `apple-touch-icon` and
  the `theme-color` metas). Icons are PNG renders of `favicon.svg`; regenerate them if it changes.
- The `serviceWorker()` plugin in `vite.config.ts` writes `dist/sw.js` after each build:
  a cache named `thethtwe-tools-<hash of every built file>` (each deployment gets a fresh cache;
  `activate` deletes older `thethtwe-tools-*` caches and claims clients), pre-caching only the
  app shell (index.html, entry JS/CSS and their static imports, Ubuntu `.woff2`, manifest,
  favicon, `icon-192.png`, `theme-init.js`). Navigations are network-first with the cached `index.html` as the
  offline fallback; hashed `/assets/*` are cache-first and cached on first use, so tool chunks
  (and pdf-lib) are only stored once a tool has been opened. It only handles same-origin GET.
- `src/app/serviceWorker.ts` registers it from `main.tsx` when `import.meta.env.PROD` — never
  in `vite dev` or Vitest. On a first visit, once the worker takes control, it re-fetches the
  chunks already loaded (from the HTTP cache, through the worker) so the open tool works offline.
  Tools never opened on a device are not available offline; the route error page says so
  when the browser is offline.
- A new worker waits until every tab of the old version is closed (no `skipWaiting`), so a
  running page never loses the chunks it was built with.
- The CSP needs no change (`worker-src 'self'` covers `/sw.js`; `connect-src` stays `'self'`).
  Never cache or proxy cross-origin requests in the worker.
- Test offline support in `npm run preview` (Chrome DevTools → Application → Service workers,
  then Network → Offline).

## Security & privacy rules (MUST)

1. **100% client-side.** No backend, no analytics, no telemetry, no third-party scripts, fonts,
   CDNs or images. All assets are bundled or in `public/`. Fonts are self-hosted via
   `@fontsource/*` packages or vendored WOFF2 files with their licence in `src/assets/fonts/`
   (bundled into `dist/assets/`) — never Google Fonts or another CDN; the CSP keeps
   `font-src 'self'`.
2. **No network calls with user data.** The production CSP (`vite.config.ts`) sets
   `connect-src 'self'`; do not loosen it. If a tool genuinely needs a network resource,
   stop and discuss first.
3. **Randomness MUST come from the Web Crypto API** (`crypto.getRandomValues`,
   `crypto.randomUUID`). `Math.random()` is banned by ESLint. Use rejection sampling to avoid
   modulo bias when mapping random bytes to a range.
4. **Hashing / encryption MUST use `crypto.subtle`.** Never hand-roll crypto primitives.
5. **Never persist sensitive inputs or outputs** (passwords, keys, tokens, secrets, hashes of
   secrets, decoded payloads) to `localStorage`, `sessionStorage`, IndexedDB, cookies, URLs or
   query strings. Keep them in React state only. Non-sensitive tool _settings_ (e.g.
   "length = 20") may be persisted under a `thethtwe-tools:<slug>:` key, wrapped in try/catch.
   Persisted today: the theme preference, and Notepad's settings and drafts (below).
   **The one exception for user text — Notepad (`thethtwe-tools:notepad:*`):** plain-text
   scratchpad drafts the user writes on purpose are auto-saved to `localStorage` on this device
   (`…:notes`; view settings in `…:settings`). It MUST stay user-controlled: a visible
   "Auto-save in browser" toggle (on by default; off stops all writes and offers to delete the
   stored copy), a two-click "Clear saved notes" wipe, a visible note advising against storing
   passwords or secrets, every access wrapped in try/catch (a full quota is reported, never
   thrown), and nothing is ever synced, sent or put in a URL. No other tool may store user
   text; a new exception needs the same treatment and an entry here.
6. **No `eval`, `new Function`, `dangerouslySetInnerHTML` or `innerHTML` with user input.**
   Render user content as text.
7. **CSP & styling:** production CSP is `style-src 'self'`. **No `style` props in JSX**
   (ESLint-enforced). Use Tailwind classes — discrete classes for meters/bars. For a truly
   continuous value, set a CSS custom property through the CSSOM from an effect via a ref
   (`el.style.setProperty('--x', …)`, CSP-safe; see `Slider.tsx`). Verify every tool in
   `npm run preview` with zero console CSP violations.
8. **No logging of user data** (`console.*` with inputs/outputs). Errors are logged locally only.
9. External links: `target="_blank"` MUST include `rel="noopener noreferrer"`.
10. New dependencies MUST be justified (prefer platform APIs), MIT-compatible, actively
    maintained, and free of network side effects.
11. **Vendored code** (when a package is unusable as a dependency) lives in
    `src/tools/<slug>/vendor/<name>/` with its full `LICENSE`, a `README.md` stating the exact
    source version, files and modifications, and a test that runs the upstream test suite
    against the port (see `zawgyi-unicode/vendor/myanmar-tools/`). Generated data is written
    with `\uXXXX` escapes — no invisible characters in source. The build keeps legal comments
    (`/*! … */`, `@license`; `vite.config.ts`) so licence notices ship with the code.

## Coding standards

- **TypeScript:** no `any`, no non-null `!` assertions, no `@ts-ignore`. Use `unknown` +
  narrowing. `noUncheckedIndexedAccess` is on: handle `undefined` from index access explicitly.
  Prefer `readonly` types and `as const satisfies …` for static data.
- **Exports:** named exports everywhere. **Exception:** a tool's entry component is a
  `default` export (required by `React.lazy`).
- **Imports:** use the `@/` alias for anything outside the current folder; relative imports
  within a folder. Type-only imports use `import type` / inline `type` (lint-enforced).
- **Components:** function components only; props interface named `<Component>Props`;
  extend `ComponentProps<'element'>` for primitives and forward `className` through `cn()`.
  A `.tsx` file exports components only (React Refresh rule) — put hooks, constants and
  helpers in a sibling `.ts` file (see `theme.ts`, `buttonVariants.ts`).
- **State:** keep logic pure and outside components (`src/tools/<slug>/logic/`), test it
  directly, and keep components thin. No global state library.
- **Keyboard shortcuts:** single-key shortcuts listen on `window`, MUST ignore events from
  text-entry targets (`isTextEntryTarget`) and events with ⌘/Ctrl/Alt held, and only the
  active view may listen (see `secret-generator/hooks/useRegenerateShortcut.ts`).
- **Effects:** avoid effects for derived state; compute during render or `useMemo`. Never call
  impure functions (`Date.now()`, `crypto.*`) during render — do it in event handlers or
  initialisers.
- **Async results from inputs** (e.g. `crypto.subtle` digests/verification): use
  `useAsync(key, run)` from `src/hooks/useAsync.ts`, where `key` uniquely identifies the inputs.
  It discards superseded results, so a slow promise can never overwrite a newer answer, and
  passes an `AbortSignal` that fires when the key changes or the component unmounts.
- **Potentially unbounded work on user input** (e.g. running user-supplied regexes) MUST run
  in a module Web Worker (`new Worker(new URL(…), { type: 'module' })`) with a hard timeout
  that terminates the worker — see `regex-tester/runner.ts`. Keep the actual logic pure in
  `logic/` so it is unit-tested without a Worker; inject the worker factory to test
  timeout/abort paths.
- **Sensitive inputs** (secrets, tokens, passwords, messages): use `TextField` / `TextArea` /
  `SecretField`, which apply `SENSITIVE_FIELD_PROPS` (no spellcheck — some browsers send it to a
  cloud service — no autocorrect/autofill, password-manager opt-outs). Secrets use
  `SecretField` (masked by default).
- **Naming:** `PascalCase.tsx` for components, `camelCase.ts` for modules, kebab-case for tool
  slugs/folders, `SCREAMING_SNAKE_CASE` for module-level constants.
- **Tests:** co-located `*.test.ts(x)`. Every tool MUST have unit tests for its pure logic;
  query the DOM by role/label (Testing Library), not by class names.
- **Formatting:** Prettier owns formatting (single quotes, semicolons, trailing commas, width 100).
  Don't hand-format; run `npm run format`.

## UI / UX design principles

- **Developer-tool aesthetic:** dark-first, high contrast, subtle 1px borders, generous spacing,
  zero clutter. One accent colour (emerald). No gradients-for-decoration, no stock imagery.
- **Semantic tokens only.** Use `bg-canvas`, `bg-surface`, `bg-surface-muted`, `border-border`,
  `border-border-strong`, `text-fg`, `text-fg-muted`, `text-fg-subtle`, `text-accent`,
  `bg-accent`/`text-accent-fg`, `text-danger`, `text-warning`. Never raw palette classes (`zinc-800`), never
  `dark:` overrides for colours — tokens already switch with the theme. Add new tokens to
  `src/index.css` for both `:root` and `.dark`.
- **Typography:** `--font-sans` is self-hosted **Ubuntu** (`@fontsource/ubuntu`, latin subset,
  weights 400/500/700, imported in `src/main.tsx`) with system sans fallbacks — zero external
  font requests. Ubuntu has no 600 face: `font-semibold` resolves to the real Ubuntu Bold (700),
  not a synthesized bold. Use only `font-normal`, `font-medium`, `font-semibold`/`font-bold`;
  importing more weights or subsets needs a reason (each adds ~30 kB).
- **Myanmar script** renders in self-hosted **Pyidaungsu 1.8.3** (SIL OFL 1.1; WOFF2 400/700 in
  `src/assets/fonts/` with `OFL.txt` and a provenance README). Its `@font-face` rules in
  `src/index.css` use `unicode-range: U+1000-109F, U+A9E0-A9FF, U+AA60-AA7F`, and it sits second
  in `--font-sans` (after Ubuntu) and last before `monospace` in `--font-mono`, so Burmese is
  always Pyidaungsu while Latin text, digits and code keep Ubuntu / the monospace stack. The file
  is only downloaded when a page shows Myanmar text (the service worker pre-caches it for
  offline use). `font-medium` uses Regular and `font-semibold`/`font-bold` use Bold. Mark
  Burmese snippets with `lang="my"`. Never use `local()` for it (version drift, fingerprinting).
  Pyidaungsu 1.8.3 shapes Myanmar only through the optional `liga`/`clig` features, which
  browsers drop under letter-spacing (`tracking-*`), so `--default-font-feature-settings` in
  `@theme` requests them explicitly. Never set `font-variant-ligatures: none` or a
  `font-feature-settings` without `liga`/`clig` on anything that can show Burmese.
- **Monospace** (`font-mono`, system stack) for code, keys, hashes, generated values, counts and
  slugs; sans for prose. Use `tabular-nums` for changing numbers.
- **Reuse primitives** from `components/ui` before writing new markup. Buttons that navigate
  are links styled with `buttonVariants()`.
- **Accessibility (MUST):** every control has a visible label or `aria-label`; full keyboard
  support; visible focus (global `:focus-visible` ring); status changes announced
  (`role="status"`/`aria-live`); colour is never the only signal; respect
  `prefers-reduced-motion` (global rule in `index.css`).
- **Responsive:** mobile-first; test at 360px wide and desktop. Page containers use
  `mx-auto max-w-6xl px-4 sm:px-6` (tools: `max-w-5xl`, provided by `ToolLayout`). Wide content
  scrolls inside its own `overflow-x-auto` box, never the page. Such a box MUST also be
  `relative`: `sr-only` text is `position: absolute`, and without a positioned ancestor it
  escapes the scroll box and widens the page (see `text-diff/components/DiffViews.tsx`).
- **Printing:** a tool that prints (e.g. Invoice Maker) renders its printable sheet into a
  `<div data-print-root className="hidden print:block">` portal under `<body>`; the global
  `@media print` rule in `index.css` then prints only that element. Printable paper uses the
  `paper` / `ink` tokens, which are identical in both themes. Never add `style` props for print.
- **Tool UX:** results update live as inputs change (no "Submit" unless the work is expensive);
  sensible defaults so the tool is useful on first paint; every output has a `CopyButton`;
  clear inline validation messages; no modals unless unavoidable.

## Adding a new tool

1. **Pick a slug** — lowercase kebab-case, descriptive, unique (e.g. `password-generator`).
2. **Create the folder** `src/tools/<slug>/`:
   ```
   src/tools/<slug>/
     meta.ts              ToolDefinition (exported const, e.g. `passwordGeneratorTool`)
     <ToolName>.tsx       default-exported page component (rendered inside ToolLayout)
     <ToolName>.test.tsx  component interaction test
     logic/               pure, framework-free modules + co-located *.test.ts
                          (a single logic.ts is fine for small tools)
     components/          (optional) tool-private components
     hooks/               (optional) tool-private hooks
   ```
3. **Write `meta.ts`:**
   ```ts
   import { KeyRound } from 'lucide-react';
   import type { ToolDefinition } from '../types';

   export const passwordGeneratorTool = {
     slug: 'password-generator',
     name: 'Password Generator',
     description: 'Generate strong, random passwords with the Web Crypto API.',
     category: 'generators',
     icon: KeyRound,
     keywords: ['passphrase', 'random', 'secure'],
     status: 'new',
     load: () => import('./PasswordGenerator'),
   } as const satisfies ToolDefinition;
   ```
   `load` MUST be a dynamic `import()` — never import the component statically.
4. **Build the component** from `components/ui` primitives. Do not render a page title,
   breadcrumb or privacy badge — `ToolLayout` provides them. Follow the security rules above.
5. **Register it:** import the definition in `src/tools/registry.ts` and add it to
   `toolRegistry`. (Add a category in `types.ts` + `categories.ts` only if none fits.)
6. **Test:** unit-test `logic/` (edge cases, invalid input, Web Crypto usage); add a small
   component test for the main interaction if it has non-trivial UI state.
7. **Verify:** `npm run check` passes with zero warnings; manually check `/tools/<slug>` in
   `npm run dev` **and** `npm run preview` (production CSP), in dark and light themes, at
   mobile and desktop widths, with keyboard only.
8. **Commit** with a focused message, e.g. `feat(tools): add password generator`.

## Git

- Branch `main`; CI deploys on every push to `main`.
- This machine has two GitHub identities. This repo uses a **repo-local** git identity
  (`thethtwe-dev`) and the SSH host alias `thethtwedev` for `origin`
  (`git@thethtwedev:thethtwe-dev/thethtwe-dev.github.io.git`). Do not change either.
- Never commit `dist/`, `node_modules/` or `.env*`.

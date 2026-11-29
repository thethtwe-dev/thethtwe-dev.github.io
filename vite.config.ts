/// <reference types="vitest/config" />
import { copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Content-Security-Policy injected into the production `index.html` only
 * (the Vite dev server needs inline scripts for HMR).
 *
 * `connect-src 'self'` is the enforcement layer behind the
 * "No Data Leaves Your Browser" promise: tools cannot fetch/XHR/WebSocket
 * to third-party origins even by accident. Do not loosen it without
 * updating the security rules in CLAUDE.md.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

function contentSecurityPolicy(): Plugin {
  const charsetMeta = /<meta charset="UTF-8"\s*\/?>/i;
  return {
    name: 'thethtwe:content-security-policy',
    apply: 'build',
    transformIndexHtml(html) {
      if (!charsetMeta.test(html)) {
        throw new Error('index.html must declare <meta charset="UTF-8" /> for CSP injection.');
      }
      // Right after <meta charset>, before any script, so the policy governs everything.
      return html.replace(
        charsetMeta,
        (match) =>
          `${match}\n    <meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`,
      );
    },
  };
}

/**
 * GitHub Pages has no SPA rewrites. Serving a copy of `index.html` as
 * `404.html` lets deep links such as `/tools/<slug>` boot the app, after
 * which React Router resolves the route client-side.
 */
function githubPagesSpaFallback(): Plugin {
  let outDir = 'dist';
  return {
    name: 'thethtwe:github-pages-spa-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      copyFileSync(resolve(outDir, 'index.html'), resolve(outDir, '404.html'));
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), contentSecurityPolicy(), githubPagesSpaFallback()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Keep /*! … */ and @license comments: vendored and bundled licences (Apache-2.0, MIT) ask
    // for their notices to travel with the code.
    rolldownOptions: { output: { comments: { legal: true } } },
  },
  // Module workers (e.g. the regex tester's sandbox) are emitted as ES modules from 'self'.
  worker: {
    format: 'es',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    restoreMocks: true,
  },
});

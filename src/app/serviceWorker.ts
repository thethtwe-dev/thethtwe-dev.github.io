/**
 * Offline support: registers /sw.js (generated at build time by the serviceWorker plugin in
 * vite.config.ts). Called from main.tsx in production builds only — never in `vite dev` or tests.
 */

/** Same-origin /assets/ URLs among resources the page has loaded (deduplicated). */
export function loadedAssetUrls(entries: readonly { name: string }[], origin: string): string[] {
  const urls = new Set<string>();
  for (const { name } of entries) {
    let url: URL;
    try {
      url = new URL(name);
    } catch {
      continue;
    }
    if (url.origin === origin && url.pathname.startsWith('/assets/')) urls.add(url.href);
  }
  return [...urls];
}

/**
 * On a first visit the page loads its chunks before the worker controls it. Once it does, fetch
 * them again (straight from the HTTP cache) through the worker, which caches them — so the tool
 * that was open also works offline.
 */
function cacheLoadedAssets(): void {
  for (const url of loadedAssetUrls(performance.getEntriesByType('resource'), location.origin)) {
    fetch(url).catch(() => undefined);
  }
}

export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  const register = () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline support is optional: the site works the same without it.
    });
  };
  navigator.serviceWorker.addEventListener('controllerchange', cacheLoadedAssets, { once: true });
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

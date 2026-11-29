import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app/App';
import { registerServiceWorker } from '@/app/serviceWorker';

// Self-hosted Ubuntu (latin subset, 400/500/700) — bundled into dist/assets by Vite, so the
// browser only ever fetches fonts from our own origin (CSP font-src 'self'). Import before
// index.css so the @font-face rules exist when the theme's font stack is applied.
import '@fontsource/ubuntu/latin-400.css';
import '@fontsource/ubuntu/latin-500.css';
import '@fontsource/ubuntu/latin-700.css';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Installable + offline (see vite.config.ts). Production only: never in `vite dev` or Vitest.
if (import.meta.env.PROD) registerServiceWorker();

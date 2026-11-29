import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Renders its children directly under <body>, hidden on screen. The global print rule in
 * index.css (`body:has(> [data-print-root])`) then prints only this element, so the printed
 * page / PDF contains the invoice and none of the app chrome.
 */
export function PrintRoot({ children }: { children: ReactNode }) {
  return createPortal(
    <div data-print-root="" className="hidden print:block">
      {children}
    </div>,
    document.body,
  );
}

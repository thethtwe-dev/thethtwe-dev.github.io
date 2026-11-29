import { type RefObject, useLayoutEffect } from 'react';

/**
 * Set CSS custom properties on an element through the CSSOM. Unlike a JSX `style` prop this is
 * allowed by the `style-src 'self'` CSP; classes such as `bg-(--preview-bg)` then read the
 * values. Runs before paint, so there is no flash of the old colour.
 */
export function useCssVariables(
  ref: RefObject<HTMLElement | null>,
  variables: Readonly<Record<string, string>>,
): void {
  // A stable string key, so a new object with the same values doesn't re-run the effect.
  const key = JSON.stringify(variables);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    for (const [name, value] of Object.entries(JSON.parse(key) as Record<string, string>)) {
      element.style.setProperty(name, value);
    }
  }, [ref, key]);
}

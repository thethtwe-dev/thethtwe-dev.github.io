import type { StorageLike } from './logic/storage';

/** localStorage, or null where the browser blocks it (e.g. storage disabled for the site). */
export function browserStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

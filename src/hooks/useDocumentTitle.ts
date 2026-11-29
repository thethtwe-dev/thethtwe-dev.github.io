import { useEffect } from 'react';

/** Set `document.title` for the current page. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

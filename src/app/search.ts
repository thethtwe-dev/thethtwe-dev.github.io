/**
 * Navigation state used to ask the home page to focus its search input
 * (header search button and the `/` or ⌘K / Ctrl+K shortcut).
 */
export const FOCUS_SEARCH_STATE = { focusSearch: true } as const;

export function isFocusSearchState(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    'focusSearch' in state &&
    state.focusSearch === true
  );
}

/** Element id of the home page search input. */
export const TOOL_SEARCH_INPUT_ID = 'tool-search';

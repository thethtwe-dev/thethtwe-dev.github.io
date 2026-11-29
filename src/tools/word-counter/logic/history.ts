/**
 * In-memory undo history for clean/transform actions. Typing replaces the text without
 * recording a step (the textarea has its own undo for typing); actions record the text they
 * replaced so they can be undone one by one. Never persisted.
 */

export const MAX_UNDO_STEPS = 50;

export interface HistoryState {
  readonly text: string;
  /** Earlier texts with the action that replaced them, most recent last. */
  readonly past: readonly { text: string; label: string }[];
}

export function createHistory(text = ''): HistoryState {
  return { text, past: [] };
}

/** Typing: replace the text, no undo step. */
export function setText(state: HistoryState, text: string): HistoryState {
  return text === state.text ? state : { ...state, text };
}

/** An action: replace the text and record an undo step (no step if nothing changed). */
export function applyAction(state: HistoryState, text: string, label: string): HistoryState {
  if (text === state.text) return state;
  return {
    text,
    past: [...state.past, { text: state.text, label }].slice(-MAX_UNDO_STEPS),
  };
}

/** Undo the last action; returns the label that was undone (null if there was nothing). */
export function undo(state: HistoryState): { state: HistoryState; label: string | null } {
  const last = state.past.at(-1);
  if (!last) return { state, label: null };
  return { state: { text: last.text, past: state.past.slice(0, -1) }, label: last.label };
}

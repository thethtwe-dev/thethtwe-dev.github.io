/** Props shared by every tab panel. */
export interface PanelProps {
  /** Whether this panel's tab is selected (only the active panel handles the `R` shortcut). */
  active: boolean;
  /** Add values to the session history (kept in memory only). */
  onRecord: (label: string, values: readonly string[]) => void;
}

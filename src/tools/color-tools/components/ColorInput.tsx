import { TextField } from '@/components/ui/TextField';

import { toHex6 } from '../logic/format';
import { parseColor } from '../logic/parse';
import { type ColorState, fromRgba, toRgba, withText } from '../logic/state';

interface ColorInputProps {
  label: string;
  state: ColorState;
  onChange: (state: ColorState) => void;
}

/** Text field that accepts any supported format, paired with the native colour picker. */
export function ColorInput({ label, state, onChange }: ColorInputProps) {
  const color = toRgba(state);
  const invalid = state.text.trim() !== '' && parseColor(state.text) === null;
  return (
    <div className="flex items-start gap-2">
      <TextField
        label={label}
        className="min-w-0 flex-1"
        value={state.text}
        placeholder="#10b981, rgb(…), hsl(…), oklch(…), Color(0xFF…)"
        error={invalid ? 'Use hex, rgb(), hsl(), oklch() or Flutter Color(0xAARRGGBB).' : null}
        onChange={(event) => {
          onChange(withText(state, event.currentTarget.value));
        }}
      />
      <label className="mt-7 shrink-0">
        <span className="sr-only">{label} picker</span>
        <input
          type="color"
          value={toHex6(color)}
          className="h-9 w-12 cursor-pointer rounded-md border border-border bg-surface p-1"
          onChange={(event) => {
            const picked = parseColor(event.currentTarget.value);
            if (picked) onChange(fromRgba({ ...picked, a: state.a }, state.h));
          }}
        />
      </label>
    </div>
  );
}

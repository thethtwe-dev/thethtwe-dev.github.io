import { Alert } from '@/components/ui/Alert';
import { TextField } from '@/components/ui/TextField';

interface VerifyFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Whether the input parses as a digest at all. */
  parsable: boolean;
  /** Matching names (e.g. ["SHA-256"]); `null` while results are unavailable. */
  matches: readonly string[] | null;
  placeholder: string;
}

/** Expected-digest input with a live match / no-match status. */
export function VerifyField({
  label,
  value,
  onChange,
  parsable,
  matches,
  placeholder,
}: VerifyFieldProps) {
  const hasInput = value.trim() !== '';
  return (
    <div className="flex flex-col gap-3">
      <TextField
        label={label}
        placeholder={placeholder}
        value={value}
        error={hasInput && !parsable ? 'Not a hex or Base64 digest.' : null}
        onChange={(event) => {
          onChange(event.currentTarget.value);
        }}
      />
      <div role="status" aria-live="polite">
        {hasInput &&
          parsable &&
          matches !== null &&
          (matches.length > 0 ? (
            <Alert variant="success" title={`Matches ${matches.join(', ')}`}>
              Compared byte-for-byte in constant time (hex is case-insensitive).
            </Alert>
          ) : (
            <Alert variant="danger" title="No match">
              None of the computed values equal the expected one.
            </Alert>
          ))}
      </div>
    </div>
  );
}

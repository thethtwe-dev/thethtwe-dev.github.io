import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';

interface EnvOptionsProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  name: string;
  onNameChange: (name: string) => void;
  error: string | null;
}

/** ".env format" toggle with a customizable variable name. */
export function EnvOptions({
  enabled,
  onEnabledChange,
  name,
  onNameChange,
  error,
}: EnvOptionsProps) {
  return (
    <div className="flex flex-col gap-3">
      <Toggle
        label=".env format"
        description={
          <>
            Output as <code className="font-mono">NAME=value</code> lines.
          </>
        }
        checked={enabled}
        onCheckedChange={onEnabledChange}
      />
      {enabled && (
        <TextField
          label="Variable name"
          value={name}
          maxLength={64}
          error={error}
          onChange={(event) => {
            onNameChange(event.currentTarget.value);
          }}
        />
      )}
    </div>
  );
}

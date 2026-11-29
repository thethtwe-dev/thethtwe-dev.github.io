import { CopyButton } from '@/components/ui/CopyButton';

/** Label / monospace value / copy, for definition lists of results. */
export function OutputRow({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex items-start gap-3 px-5 py-3">
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-fg-muted">
          {label}
          {note && <span className="text-fg-subtle"> · {note}</span>}
        </dt>
        <dd className="mt-0.5 font-mono text-sm break-all text-fg">{value}</dd>
      </div>
      <CopyButton iconOnly value={value} label={`Copy ${label}`} />
    </div>
  );
}

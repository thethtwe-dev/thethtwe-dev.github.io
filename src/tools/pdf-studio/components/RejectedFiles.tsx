import { Alert } from '@/components/ui/Alert';
import { formatBytes } from '@/utils/format';

import { LARGE_INPUT_BYTES, type Rejected } from '../logic/files';

export function RejectedFiles({ rejected }: { rejected: readonly Rejected[] }) {
  if (rejected.length === 0) return null;
  return (
    <Alert
      variant="warning"
      role="alert"
      title={`${String(rejected.length)} ${rejected.length === 1 ? 'file was' : 'files were'} skipped`}
    >
      <ul className="flex flex-col gap-0.5">
        {rejected.map((file, index) => (
          <li key={`${file.name}-${String(index)}`}>
            <span className="font-medium break-all text-fg">{file.name}</span> — {file.reason}
          </li>
        ))}
      </ul>
    </Alert>
  );
}

export function LargeInputWarning({ bytes }: { bytes: number }) {
  if (bytes <= LARGE_INPUT_BYTES) return null;
  return (
    <Alert variant="warning" title={`Large input: ${formatBytes(bytes)}`}>
      Everything is processed in your browser’s memory, so very large jobs can be slow or fail on
      devices with little RAM. Nothing is uploaded.
    </Alert>
  );
}

import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

import { useNow } from '../hooks/useNow';
import { evaluateValidity, summarizeClaims, type ValidityStatus } from '../logic/claims';
import type { JsonObject } from '../logic/decode';

const VALIDITY: Readonly<Record<ValidityStatus, { label: string; variant: BadgeVariant }>> = {
  valid: { label: 'Valid', variant: 'accent' },
  expired: { label: 'Expired', variant: 'danger' },
  'not-yet-valid': { label: 'Not yet valid', variant: 'warning' },
};

/** Registered claims with human-readable times and a live (1 s) validity badge. */
export function ClaimsCard({ payload }: { payload: JsonObject }) {
  const now = useNow(1000);
  const validity = evaluateValidity(payload, now);
  const rows = summarizeClaims(payload, now);
  const badge = VALIDITY[validity.status];

  return (
    <Card className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
        <h3 className="text-sm font-medium text-fg">Registered claims</h3>
        <div className="flex items-center gap-2" role="status" aria-live="polite">
          {validity.status === 'valid' && !validity.hasExpiry && (
            <span className="text-xs text-fg-subtle">no exp claim</span>
          )}
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-5 py-6 text-sm text-fg-muted">
          No registered claims (<code className="font-mono">iss sub aud exp nbf iat jti</code>) in
          this payload.
        </p>
      ) : (
        <dl className="divide-y divide-border">
          {rows.map((row) => (
            <div
              key={row.claim}
              className="grid gap-1 px-5 py-3 sm:grid-cols-[7.5rem_minmax(0,1fr)]"
            >
              <dt>
                <code className="font-mono text-sm text-accent">{row.claim}</code>
                <span className="block text-xs text-fg-muted">{row.label}</span>
              </dt>
              <dd className="min-w-0">
                {row.time ? (
                  <>
                    <p className="text-sm text-fg">{row.time.local}</p>
                    <p className="mt-0.5 flex flex-wrap gap-x-2 font-mono text-xs text-fg-muted">
                      <span>{row.value}</span>
                      <span aria-hidden="true">·</span>
                      <span>{row.time.utc}</span>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">{row.time.relative}</span>
                    </p>
                  </>
                ) : (
                  <p className="font-mono text-sm break-all text-fg">{row.value}</p>
                )}
                {row.problem && <p className="mt-1 text-xs text-warning">{row.problem}</p>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}

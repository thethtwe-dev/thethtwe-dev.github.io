import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { SecretField } from '@/components/ui/SecretField';
import { useAsync } from '@/hooks/useAsync';
import {
  BYTE_FORMAT_LABELS,
  type ByteFormat,
  type Bytes,
  decodeBytes,
  toHex,
} from '@/utils/encoding';

import type { DecodedJwt } from '../logic/decode';
import { type AlgClass, type HmacHash, verifyHmacSignature } from '../logic/verify';

const SECRET_FORMATS: readonly Option<ByteFormat>[] = (
  ['utf8', 'base64url', 'base64', 'hex'] as const
).map((format) => ({ value: format, label: BYTE_FORMAT_LABELS[format] }));

interface SignatureCardProps {
  jwt: DecodedJwt;
  alg: AlgClass;
  secret: string;
  onSecretChange: (secret: string) => void;
  secretFormat: ByteFormat;
  onSecretFormatChange: (format: ByteFormat) => void;
}

function parseKey(secret: string, format: ByteFormat): { key: Bytes | null; error: string | null } {
  if (secret === '') return { key: null, error: null };
  try {
    const key = decodeBytes(secret, format);
    return key.length === 0
      ? { key: null, error: 'The secret decodes to zero bytes.' }
      : { key, error: null };
  } catch (error) {
    return { key: null, error: error instanceof Error ? error.message : 'Invalid secret.' };
  }
}

function HmacVerification({
  jwt,
  alg,
  hash,
  secret,
  onSecretChange,
  secretFormat,
  onSecretFormatChange,
}: Omit<SignatureCardProps, 'alg'> & { alg: string; hash: HmacHash }) {
  const { key, error } = parseKey(secret, secretFormat);
  const verifyKey = key
    ? [hash, jwt.signingInput, jwt.segments.signature, toHex(key)].join('\u0000')
    : null;
  const verification = useAsync(verifyKey, () =>
    key ? verifyHmacSignature(jwt, hash, key) : Promise.resolve(false),
  );

  return (
    <div className="flex flex-col gap-5 p-5">
      <SecretField
        label="Secret"
        placeholder="Shared HMAC secret"
        value={secret}
        error={error}
        hint="Used only in this tab to check the signature — never stored or sent."
        onChange={(event) => {
          onSecretChange(event.currentTarget.value);
        }}
      />
      <OptionGroup
        legend="Secret format"
        options={SECRET_FORMATS}
        value={secretFormat}
        onValueChange={onSecretFormatChange}
      />
      <div role="status" aria-live="polite">
        {verification.status === 'idle' && !error && (
          <p className="text-sm text-fg-muted">Enter the secret to verify this {alg} signature.</p>
        )}
        {verification.status === 'pending' && <p className="text-sm text-fg-muted">Verifying…</p>}
        {verification.status === 'success' &&
          (verification.value ? (
            <Alert variant="success" title="Verified">
              The signature matches: this token was signed with this secret and hasn’t been
              modified.
            </Alert>
          ) : (
            <Alert variant="danger" title="Invalid signature">
              The secret is wrong, its format is wrong, or the header/payload was changed after
              signing.
            </Alert>
          ))}
        {verification.status === 'error' && (
          <Alert variant="danger" title="Couldn’t verify">
            {verification.error instanceof Error
              ? verification.error.message
              : 'Verification failed.'}
          </Alert>
        )}
      </div>
    </div>
  );
}

export function SignatureCard(props: SignatureCardProps) {
  const { jwt, alg } = props;
  const algLabel = alg.kind === 'hmac' || alg.kind === 'asymmetric' ? alg.alg : null;

  return (
    <Card className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
        <h3 className="text-sm font-medium text-fg">Signature</h3>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-fg-subtle">{jwt.signature.length} bytes</span>
          {algLabel && (
            <Badge variant="outline" className="font-mono">
              {algLabel}
            </Badge>
          )}
        </div>
      </div>

      {alg.kind === 'hmac' && <HmacVerification {...props} alg={alg.alg} hash={alg.hash} />}
      {alg.kind === 'none' && (
        <div className="p-5">
          <Alert variant="danger" title="Nothing to verify">
            Unsecured tokens carry no signature.
          </Alert>
        </div>
      )}
      {alg.kind === 'asymmetric' && (
        <div className="p-5">
          <Alert title="HMAC verification only">
            {alg.alg} ({alg.family}) tokens are signed with a private key and verified with the
            issuer’s public key. This inspector verifies HMAC signatures (HS256 / HS384 / HS512)
            only — verify {alg.alg} tokens against the issuer’s JWKS in your backend.
          </Alert>
        </div>
      )}
      {alg.kind === 'unknown' && (
        <div className="p-5">
          <Alert variant="warning" title="Unrecognised algorithm">
            {alg.alg === null
              ? 'The header has no "alg" string, so the signature cannot be checked.'
              : `"${alg.alg}" is not a standard JWS algorithm.`}
          </Alert>
        </div>
      )}
    </Card>
  );
}

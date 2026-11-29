import { Eraser, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { TextArea } from '@/components/ui/TextArea';
import type { ByteFormat } from '@/utils/encoding';

import { ClaimsCard } from './components/ClaimsCard';
import { SignatureCard } from './components/SignatureCard';
import { decodeJwt, describeJwtError } from './logic/decode';
import { createSampleJwt } from './logic/sample';
import { classifyAlg } from './logic/verify';

/**
 * JWT Inspector — decode a JWS locally, summarise its registered claims, and verify HMAC
 * signatures with `crypto.subtle`. The token and secret live in React state only.
 */
export default function JwtInspector() {
  const [token, setToken] = useState('');
  const [secret, setSecret] = useState('');
  const [secretFormat, setSecretFormat] = useState<ByteFormat>('utf8');

  const result = useMemo(() => decodeJwt(token), [token]);
  const jwt = result.ok ? result.jwt : null;
  const error = result.ok ? null : describeJwtError(result.error) || null;
  const alg = jwt ? classifyAlg(jwt.header.alg) : null;

  async function loadSample() {
    const sample = await createSampleJwt();
    setToken(sample.token);
    setSecret(sample.secret);
    setSecretFormat(sample.secretFormat);
  }

  function clear() {
    setToken('');
    setSecret('');
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-5">
        <TextArea
          label="Encoded token"
          rows={5}
          placeholder="Paste a JWT — eyJhbGciOi…"
          value={token}
          error={error}
          hint="Decoded locally. A Bearer prefix and line breaks are ignored."
          onChange={(event) => {
            setToken(event.currentTarget.value);
          }}
          actions={
            <>
              <Button variant="outline" size="sm" onClick={() => void loadSample()}>
                <Sparkles aria-hidden="true" />
                Load sample
              </Button>
              <Button variant="ghost" size="sm" onClick={clear} disabled={!token && !secret}>
                <Eraser aria-hidden="true" />
                Clear
              </Button>
            </>
          }
        />
      </Card>

      {jwt && alg ? (
        <>
          {alg.kind === 'none' && (
            <Alert variant="danger" title="Unsecured token: alg is “none”" role="alert">
              This token has no signature, so anyone can create or modify it. Never accept
              <code className="mx-1 font-mono">alg: none</code>in production — pin the expected
              algorithm when verifying.
            </Alert>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <CodeBlock
              title="Header"
              label="Decoded header JSON"
              code={JSON.stringify(jwt.header, null, 2)}
              badge={
                typeof jwt.header.alg === 'string' ? (
                  <Badge variant={alg.kind === 'none' ? 'danger' : 'outline'} className="font-mono">
                    {jwt.header.alg}
                  </Badge>
                ) : undefined
              }
            />
            <CodeBlock
              title="Payload"
              label="Decoded payload JSON"
              code={JSON.stringify(jwt.payload, null, 2)}
              badge={
                <Badge variant="neutral" className="font-mono">
                  {Object.keys(jwt.payload).length} claims
                </Badge>
              }
            />
          </div>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <ClaimsCard payload={jwt.payload} />
            <SignatureCard
              jwt={jwt}
              alg={alg}
              secret={secret}
              onSecretChange={setSecret}
              secretFormat={secretFormat}
              onSecretFormatChange={setSecretFormat}
            />
          </div>
        </>
      ) : (
        !error && (
          <p className="rounded-xl border border-dashed border-border-strong px-5 py-10 text-center text-sm text-fg-muted">
            Paste a token above or load a sample to see its header, payload, claims and signature.
          </p>
        )
      )}
    </div>
  );
}

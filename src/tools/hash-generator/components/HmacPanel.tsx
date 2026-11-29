import { useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { SecretField } from '@/components/ui/SecretField';
import { TextArea } from '@/components/ui/TextArea';
import { useAsync } from '@/hooks/useAsync';
import {
  BYTE_FORMAT_LABELS,
  type ByteFormat,
  toHex,
  tryDecodeBytes,
  utf8Encode,
} from '@/utils/encoding';

import { matchesDigest, parseExpectedDigest } from '../logic/compare';
import { computeHmac, HMAC_ALGORITHMS, type HmacAlgorithm } from '../logic/hmac';
import { encodeDigest, type OutputEncoding } from '../logic/output';
import { ENCODING_OPTIONS } from './options';
import { VerifyField } from './VerifyField';

const KEY_FORMATS: readonly Option<ByteFormat>[] = (
  ['utf8', 'base64url', 'base64', 'hex'] as const
).map((format) => ({ value: format, label: BYTE_FORMAT_LABELS[format] }));

const ALGORITHM_OPTIONS: readonly Option<HmacAlgorithm>[] = HMAC_ALGORITHMS.map((algorithm) => ({
  value: algorithm,
  label: algorithm,
}));

export function HmacPanel() {
  const [secret, setSecret] = useState('');
  const [keyFormat, setKeyFormat] = useState<ByteFormat>('utf8');
  const [message, setMessage] = useState('');
  const [algorithm, setAlgorithm] = useState<HmacAlgorithm>('HMAC-SHA256');
  const [encoding, setEncoding] = useState<OutputEncoding>('hex');
  const [expected, setExpected] = useState('');

  const decoded = secret === '' ? null : tryDecodeBytes(secret, keyFormat);
  const key = decoded?.ok && decoded.bytes.length > 0 ? decoded.bytes : null;
  const keyError = decoded && !decoded.ok ? decoded.error : null;

  const computeKey = key ? [algorithm, toHex(key), message].join('\u0000') : null;
  const mac = useAsync(computeKey, () =>
    key ? computeHmac(algorithm, key, utf8Encode(message)) : Promise.reject(new Error('No key')),
  );
  const value = mac.status === 'success' ? encodeDigest(mac.value, encoding) : null;
  const matches =
    mac.status === 'success' ? (matchesDigest(expected, mac.value) ? [algorithm] : []) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <Card className="flex flex-col gap-5 p-5">
        <SecretField
          label="Secret key"
          placeholder="Shared secret"
          value={secret}
          error={keyError}
          hint="Kept in memory only — never stored or sent."
          onChange={(event) => {
            setSecret(event.currentTarget.value);
          }}
        />
        <OptionGroup
          legend="Key format"
          options={KEY_FORMATS}
          value={keyFormat}
          onValueChange={setKeyFormat}
        />
        <TextArea
          label="Message"
          rows={5}
          placeholder="Message to authenticate (UTF-8)"
          value={message}
          onChange={(event) => {
            setMessage(event.currentTarget.value);
          }}
        />
        <OptionGroup
          legend="Algorithm"
          mono
          options={ALGORITHM_OPTIONS}
          value={algorithm}
          onValueChange={setAlgorithm}
        />
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4">
          <h3 className="text-sm font-medium text-fg">{algorithm}</h3>
          <OptionGroup
            legend={<span className="sr-only">Output encoding</span>}
            options={ENCODING_OPTIONS}
            value={encoding}
            onValueChange={setEncoding}
          />
        </div>
        <div className="p-5" role="status" aria-live="polite">
          {value !== null ? (
            <div className="flex items-start gap-3">
              <code
                aria-label="HMAC output"
                className="min-w-0 flex-1 font-mono text-sm break-all text-fg select-all"
              >
                {value}
              </code>
              <CopyButton iconOnly value={value} label="Copy HMAC" />
            </div>
          ) : mac.status === 'error' ? (
            <Alert variant="danger" title="Couldn’t compute the HMAC">
              {mac.error instanceof Error ? mac.error.message : 'Unknown error.'}
            </Alert>
          ) : (
            <p className="text-sm text-fg-muted">
              {mac.status === 'pending' ? 'Computing…' : 'Enter a secret key to compute the HMAC.'}
            </p>
          )}
        </div>
        <div className="border-t border-border bg-surface-muted/40 p-5">
          <VerifyField
            label="Verify HMAC"
            placeholder="Expected HMAC (hex or Base64)"
            value={expected}
            onChange={setExpected}
            parsable={parseExpectedDigest(expected).length > 0}
            matches={matches}
          />
        </div>
      </Card>
    </div>
  );
}

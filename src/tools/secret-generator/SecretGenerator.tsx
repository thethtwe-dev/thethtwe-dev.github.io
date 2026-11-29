import { Fingerprint, KeyRound, KeySquare, WholeWord } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';

import { Tabs } from '@/components/ui/Tabs';

import { ApiKeyPanel } from './components/ApiKeyPanel';
import { PassphrasePanel } from './components/PassphrasePanel';
import { PasswordPanel } from './components/PasswordPanel';
import { SessionHistory } from './components/SessionHistory';
import { TokenPanel } from './components/TokenPanel';
import { addToHistory, type HistoryEntry } from './logic/history';

type SecretTab = 'password' | 'passphrase' | 'api-key' | 'token';

function TabLabel({ icon: Icon, children }: { icon: typeof KeyRound; children: string }) {
  return (
    <>
      <Icon aria-hidden="true" className="hidden size-4 sm:block" />
      {children}
    </>
  );
}

function ShortcutHint() {
  return (
    <p className="hidden items-center gap-1.5 text-xs text-fg-subtle sm:flex">
      Press
      <kbd className="rounded border border-border bg-surface-muted px-1.5 font-mono text-[10px] text-fg-muted">
        R
      </kbd>
      to regenerate
    </p>
  );
}

/**
 * Secret Generator — passwords, passphrases, API keys and tokens, generated locally with
 * the Web Crypto API. Session history lives in React state only (never persisted).
 */
export default function SecretGenerator() {
  const [tab, setTab] = useState<SecretTab>('password');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const nextHistoryId = useRef(0);

  const recordHistory = useCallback((label: string, values: readonly string[]) => {
    const createdAt = Date.now();
    const entries = values.map((value) => {
      nextHistoryId.current += 1;
      return { id: `history-${nextHistoryId.current}`, label, value, createdAt };
    });
    setHistory((previous) => addToHistory(previous, entries));
  }, []);

  return (
    <div className="flex flex-col gap-8">
      <Tabs
        label="Secret type"
        value={tab}
        onValueChange={setTab}
        fullWidth
        aside={<ShortcutHint />}
        items={[
          {
            value: 'password',
            label: <TabLabel icon={KeyRound}>Password</TabLabel>,
            content: <PasswordPanel active={tab === 'password'} onRecord={recordHistory} />,
          },
          {
            value: 'passphrase',
            label: <TabLabel icon={WholeWord}>Passphrase</TabLabel>,
            content: <PassphrasePanel active={tab === 'passphrase'} onRecord={recordHistory} />,
          },
          {
            value: 'api-key',
            label: <TabLabel icon={KeySquare}>API Key</TabLabel>,
            content: <ApiKeyPanel active={tab === 'api-key'} onRecord={recordHistory} />,
          },
          {
            value: 'token',
            label: <TabLabel icon={Fingerprint}>Token</TabLabel>,
            content: <TokenPanel active={tab === 'token'} onRecord={recordHistory} />,
          },
        ]}
      />
      <SessionHistory
        entries={history}
        onClear={() => {
          setHistory([]);
        }}
      />
    </div>
  );
}

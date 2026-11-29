import { KeyRound } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const secretGeneratorTool = {
  slug: 'secret-generator',
  name: 'Secret Generator',
  description:
    'Generate cryptographically secure passwords, passphrases, API keys, and tokens locally.',
  category: 'generators',
  icon: KeyRound,
  keywords: [
    'password',
    'passphrase',
    'api key',
    'token',
    'jwt',
    'uuid',
    'nanoid',
    'webhook',
    'hmac',
    'crypto',
    'random',
  ],
  status: 'new',
  load: () => import('./SecretGenerator'),
} as const satisfies ToolDefinition;

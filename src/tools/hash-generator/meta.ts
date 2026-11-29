import { Hash } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const hashGeneratorTool = {
  slug: 'hash-generator',
  name: 'Hash & HMAC Studio',
  description:
    'SHA-256/384/512 and SHA-1 checksums for text or files, plus HMAC signing and verification.',
  category: 'security',
  icon: Hash,
  keywords: ['hash', 'sha256', 'sha512', 'sha1', 'hmac', 'checksum', 'digest', 'file', 'crypto'],
  status: 'new',
  load: () => import('./HashStudio'),
} as const satisfies ToolDefinition;

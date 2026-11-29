import { FileKey } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const jwtInspectorTool = {
  slug: 'jwt-inspector',
  name: 'JWT Inspector',
  description:
    'Decode JSON Web Tokens, check expiry claims, and verify HS256/384/512 signatures locally.',
  category: 'encoding',
  icon: FileKey,
  keywords: ['jwt', 'json web token', 'decode', 'verify', 'hmac', 'claims', 'auth', 'base64url'],
  status: 'new',
  load: () => import('./JwtInspector'),
} as const satisfies ToolDefinition;

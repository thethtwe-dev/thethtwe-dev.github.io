import { FileCode2 } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const base64EncoderTool = {
  slug: 'base64-encoder',
  name: 'Base64 & URL Encoder',
  description:
    'Encode and decode Base64, Base64URL and data URIs (text or files), URL percent-encoding and HTML entities.',
  category: 'encoding',
  icon: FileCode2,
  keywords: [
    'base64',
    'base64url',
    'url',
    'encode',
    'decode',
    'data uri',
    'html entities',
    'query string',
    'percent',
  ],
  status: 'new',
  load: () => import('./Base64Encoder'),
} as const satisfies ToolDefinition;

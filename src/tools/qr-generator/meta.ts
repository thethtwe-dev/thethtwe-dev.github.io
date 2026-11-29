import { QrCode } from 'lucide-react';

import type { ToolDefinition } from '../types';

export const qrGeneratorTool = {
  slug: 'qr-generator',
  name: 'QR Code Generator',
  description: 'Create QR codes for links, text, Wi-Fi, email and phone/SMS. Export SVG or PNG.',
  category: 'generators',
  icon: QrCode,
  keywords: ['qr', 'qrcode', 'wifi', 'url', 'svg', 'png', 'barcode', 'scan'],
  status: 'new',
  load: () => import('./QrGenerator'),
} as const satisfies ToolDefinition;

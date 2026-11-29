/** Warn about hard-to-scan QR colour choices, using the shared WCAG contrast helpers. */

import { contrastRatio, relativeLuminance, type Rgb } from '@/utils/color';

/** Below this, many phone cameras struggle to read the code reliably. */
export const MIN_SCAN_CONTRAST = 4.5;

export type ScanRisk = 'ok' | 'low-contrast' | 'inverted';

/**
 * `low-contrast` when the ratio is under MIN_SCAN_CONTRAST; otherwise `inverted` when the
 * modules are lighter than the background (light-on-dark), which some scanners can't read.
 */
export function assessColors(foreground: Rgb, background: Rgb): { ratio: number; risk: ScanRisk } {
  const ratio = contrastRatio(foreground, background);
  if (ratio < MIN_SCAN_CONTRAST) return { ratio, risk: 'low-contrast' };
  if (relativeLuminance(foreground) > relativeLuminance(background))
    return { ratio, risk: 'inverted' };
  return { ratio, risk: 'ok' };
}

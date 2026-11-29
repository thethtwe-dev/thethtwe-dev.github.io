import { Alert } from '@/components/ui/Alert';

/** Shown whenever the output is Zawgyi, which only displays correctly with a Zawgyi font. */
export function ZawgyiNote() {
  return (
    <Alert title="Zawgyi output looks garbled here — that’s expected">
      Zawgyi text only displays correctly with a Zawgyi font. Most phones and computers now use
      Unicode fonts, so this preview shows the characters in the wrong shapes. Copy or download it
      for apps and devices that still use Zawgyi. (No fonts are downloaded by this page.)
    </Alert>
  );
}

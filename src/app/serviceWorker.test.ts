import { describe, expect, it } from 'vitest';

import { loadedAssetUrls } from './serviceWorker';

describe('loadedAssetUrls', () => {
  it('keeps same-origin /assets/ URLs only, once each', () => {
    const origin = 'https://tools.example';
    expect(
      loadedAssetUrls(
        [
          { name: 'https://tools.example/assets/index-abc.js' },
          { name: 'https://tools.example/assets/Notepad-def.js' },
          { name: 'https://tools.example/assets/index-abc.js' },
          { name: 'https://tools.example/theme-init.js' },
          { name: 'https://cdn.example/assets/evil.js' },
          { name: 'not a url' },
        ],
        origin,
      ),
    ).toEqual([
      'https://tools.example/assets/index-abc.js',
      'https://tools.example/assets/Notepad-def.js',
    ]);
  });
});

import { describe, expect, it } from 'vitest';

import { unicodeToZawgyi, zawgyiToUnicode } from '../vendor/myanmar-tools/converter';
import { UNICODE_SAMPLE, ZAWGYI_SAMPLE } from './sample';

/**
 * [Unicode, Zawgyi] pairs covering kinzi, stacked consonants, medials ya-pin / ya-yit / wa-hswe /
 * ha-hto, tall aa and great sa. Each Zawgyi form was checked against ICU's Zawgyi-my
 * transliterator (macOS CFStringTransform) when the vendored rules were added.
 */
const VOCABULARY: readonly (readonly [string, string])[] = [
  ['မင်္ဂလာပါ', 'မဂၤလာပါ'],
  ['မြန်မာနိုင်ငံ', 'ျမန္မာႏိုင္ငံ'],
  ['ကျောင်းသား', 'ေက်ာင္းသား'],
  ['ပြည်ထောင်စု', 'ျပည္ေထာင္စု'],
  ['ရန်ကုန်', 'ရန္ကုန္'],
  ['မန္တလေး', 'မႏၲေလး'],
  ['စက္ကူ', 'စကၠူ'],
  ['အင်္ဂလိပ်', 'အဂၤလိပ္'],
  ['ဒေါ်', 'ေဒၚ'],
  ['ပါ', 'ပါ'],
  ['ကြွေး', 'ေႂကြး'],
  ['နှုတ်', 'ႏႈတ္'],
  ['သင်္ချိုင်း', 'သခ်ၤိဳင္း'],
  ['ပြော့', 'ေျပာ့'],
  ['လှေကား', 'ေလွကား'],
  ['ဗိုလ်ချုပ်', 'ဗိုလ္ခ်ဳပ္'],
  ['ကျွန်ုပ်', 'ကြၽႏ္ုပ္'],
  ['ဝေဠု', 'ေဝဠု'],
  ['ဥက္ကဋ္ဌ', 'ဥကၠ႒'],
];

describe('Myanmar vocabulary', () => {
  it.each(VOCABULARY)('converts %s ↔ %s', (unicode, zawgyi) => {
    expect(unicodeToZawgyi(unicode)).toBe(zawgyi);
    expect(zawgyiToUnicode(zawgyi)).toBe(unicode);
  });

  it('round-trips the samples Unicode → Zawgyi → Unicode', () => {
    expect(zawgyiToUnicode(unicodeToZawgyi(UNICODE_SAMPLE))).toBe(UNICODE_SAMPLE);
    expect(zawgyiToUnicode(ZAWGYI_SAMPLE)).toBe(UNICODE_SAMPLE);
  });
});

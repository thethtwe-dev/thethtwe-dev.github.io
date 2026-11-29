import { add, dec, div, floor, fromInt, mul, type Rational, rational } from '@/utils/rational';

/**
 * Myanmar gold weights (ရွှေချိန်): 1 ကျပ်သား (kyattha) = 16 ပဲ (pe) = 128 ရွေး (yway).
 * The gram value of a kyattha depends on the standard in use.
 */
export const PE_PER_KYAT = 16n;
export const YWAY_PER_PE = 8n;
export const YWAY_PER_KYAT = PE_PER_KYAT * YWAY_PER_PE;

export type KyatthaStandard = 'market' | 'traditional';

export const KYATTHA_STANDARDS: Readonly<
  Record<KyatthaStandard, { grams: Rational; label: string; detail: string }>
> = {
  market: {
    grams: dec('16.606'),
    label: 'Gold market standard',
    detail: '16.606 g per kyattha (Yangon gold market)',
  },
  traditional: {
    grams: dec('16.3293'),
    label: 'Traditional mass',
    detail: '16.3293 g per kyattha (1/100 viss)',
  },
};

export const GRAMS_PER_TROY_OUNCE = dec('31.1034768');
export const GRAMS_PER_KILOGRAM = dec('1000');

export interface Compound {
  kyat: Rational;
  pe: Rational;
  yway: Rational;
}

/** Total weight in yway. Inputs may exceed 16 pe / 8 yway; they simply add up. */
export function compoundToYway({ kyat, pe, yway }: Compound): Rational {
  return add(add(mul(kyat, fromInt(YWAY_PER_KYAT)), mul(pe, fromInt(YWAY_PER_PE))), yway);
}

export function ywayToGrams(yway: Rational, standard: KyatthaStandard): Rational {
  return div(mul(yway, KYATTHA_STANDARDS[standard].grams), fromInt(YWAY_PER_KYAT));
}

export function gramsToYway(grams: Rational, standard: KyatthaStandard): Rational {
  return div(mul(grams, fromInt(YWAY_PER_KYAT)), KYATTHA_STANDARDS[standard].grams);
}

export interface Breakdown {
  kyat: bigint;
  pe: bigint;
  /** Yway rounded to 2 decimals, as hundredths (e.g. 350n = 3.5 yway). */
  ywayHundredths: bigint;
}

/**
 * Split a weight into ကျပ် / ပဲ / ရွေး. The total is rounded to 0.01 yway *before* splitting,
 * so a remainder can never round up to "8 yway".
 */
export function breakdown(totalYway: Rational): Breakdown {
  const hundredths = floor(add(mul(totalYway, fromInt(100n)), rational(1n, 2n)));
  const perKyat = YWAY_PER_KYAT * 100n;
  const perPe = YWAY_PER_PE * 100n;
  return {
    kyat: hundredths / perKyat,
    pe: (hundredths % perKyat) / perPe,
    ywayHundredths: hundredths % perPe,
  };
}

export function ywayText(hundredths: bigint): string {
  const whole = hundredths / 100n;
  const fraction = (hundredths % 100n).toString().padStart(2, '0').replace(/0+$/, '');
  return fraction === '' ? whole.toString() : `${whole.toString()}.${fraction}`;
}

export interface GoldPrices {
  total: Rational;
  perPe: Rational;
  perYway: Rational;
  perGram: Rational;
}

/** Prices from the price of one kyattha (e.g. in MMK) for a weight given in yway. */
export function goldPrices(
  pricePerKyattha: Rational,
  totalYway: Rational,
  standard: KyatthaStandard,
): GoldPrices {
  return {
    total: div(mul(pricePerKyattha, totalYway), fromInt(YWAY_PER_KYAT)),
    perPe: div(pricePerKyattha, fromInt(PE_PER_KYAT)),
    perYway: div(pricePerKyattha, fromInt(YWAY_PER_KYAT)),
    perGram: div(pricePerKyattha, KYATTHA_STANDARDS[standard].grams),
  };
}

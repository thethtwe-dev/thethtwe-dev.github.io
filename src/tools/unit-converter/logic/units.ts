import { add, dec, div, mul, ONE, type Rational, sub } from '@/utils/rational';

export interface UnitDef {
  id: string;
  /** Short symbol, e.g. "sq ft". */
  symbol: string;
  /** English name. */
  name: string;
  /** Burmese name, when there is a common one. */
  myanmar?: string;
  /** Exact size in the category's base unit. */
  factor: Rational;
}

export type UnitCategory = 'length' | 'area' | 'weight' | 'data';

const unit = (id: string, symbol: string, name: string, factor: string, myanmar?: string) =>
  ({ id, symbol, name, factor: dec(factor), myanmar }) satisfies UnitDef;

/** Base: metre. International yard and pound (1959): 1 in = 0.0254 m exactly. */
export const LENGTH_UNITS: readonly UnitDef[] = [
  unit('mm', 'mm', 'Millimetre', '0.001', 'မီလီမီတာ'),
  unit('cm', 'cm', 'Centimetre', '0.01', 'စင်တီမီတာ'),
  unit('m', 'm', 'Metre', '1', 'မီတာ'),
  unit('km', 'km', 'Kilometre', '1000', 'ကီလိုမီတာ'),
  unit('in', 'in', 'Inch', '0.0254', 'လက်မ'),
  unit('ft', 'ft', 'Foot', '0.3048', 'ပေ'),
  unit('yd', 'yd', 'Yard', '0.9144', 'ကိုက်'),
  unit('mi', 'mi', 'Mile', '1609.344', 'မိုင်'),
  unit('taung', 'taung', 'Cubit (18 in)', '0.4572', 'တောင်'),
  unit('lan', 'lan', 'Fathom (6 ft)', '1.8288', 'လံ'),
];

/** Base: square metre. 1 acre = 43,560 sq ft exactly. */
export const AREA_UNITS: readonly UnitDef[] = [
  unit('sqft', 'sq ft', 'Square foot', '0.09290304', 'ပေပတ်လည်'),
  unit('m2', 'm²', 'Square metre', '1', 'စတုရန်းမီတာ'),
  unit('sqyd', 'sq yd', 'Square yard', '0.83612736', 'စတုရန်းကိုက်'),
  unit('acre', 'acre', 'Acre', '4046.8564224', 'ဧက'),
  unit('ha', 'ha', 'Hectare', '10000', 'ဟက်တာ'),
  unit('km2', 'km²', 'Square kilometre', '1000000', 'စတုရန်းကီလိုမီတာ'),
  unit('sqmi', 'sq mi', 'Square mile', '2589988.110336', 'စတုရန်းမိုင်'),
];

/** Base: gram. Viss (ပိဿာ) = 1.63293 kg; kyattha (ကျပ်သား) = 1/100 viss. */
export const WEIGHT_UNITS: readonly UnitDef[] = [
  unit('mg', 'mg', 'Milligram', '0.001', 'မီလီဂရမ်'),
  unit('g', 'g', 'Gram', '1', 'ဂရမ်'),
  unit('kg', 'kg', 'Kilogram', '1000', 'ကီလိုဂရမ်'),
  unit('t', 't', 'Metric ton', '1000000', 'တန်'),
  unit('oz', 'oz', 'Ounce', '28.349523125', 'အောင်စ'),
  unit('lb', 'lb', 'Pound', '453.59237', 'ပေါင်'),
  unit('viss', 'viss', 'Viss', '1632.93', 'ပိဿာ'),
  unit('kyattha', 'kyattha', 'Kyattha', '16.3293', 'ကျပ်သား'),
];

/** Base: byte. Decimal (SI) and binary (IEC) prefixes. */
export const DECIMAL_DATA_UNITS: readonly UnitDef[] = [
  unit('B', 'B', 'Byte', '1'),
  unit('KB', 'KB', 'Kilobyte', '1e3'),
  unit('MB', 'MB', 'Megabyte', '1e6'),
  unit('GB', 'GB', 'Gigabyte', '1e9'),
  unit('TB', 'TB', 'Terabyte', '1e12'),
];
export const BINARY_DATA_UNITS: readonly UnitDef[] = [
  unit('KiB', 'KiB', 'Kibibyte', '1024'),
  unit('MiB', 'MiB', 'Mebibyte', '1048576'),
  unit('GiB', 'GiB', 'Gibibyte', '1073741824'),
  unit('TiB', 'TiB', 'Tebibyte', '1099511627776'),
];
export const DATA_UNITS: readonly UnitDef[] = [...DECIMAL_DATA_UNITS, ...BINARY_DATA_UNITS];

export const UNITS: Readonly<Record<UnitCategory, readonly UnitDef[]>> = {
  length: LENGTH_UNITS,
  area: AREA_UNITS,
  weight: WEIGHT_UNITS,
  data: DATA_UNITS,
};

export function findUnit(category: UnitCategory, id: string): UnitDef | undefined {
  return UNITS[category].find((candidate) => candidate.id === id);
}

/** Exact conversion between two units of the same category. */
export function convert(value: Rational, from: UnitDef, to: UnitDef): Rational {
  return div(mul(value, from.factor), to.factor);
}

/* ------------------------------------------------------------------ temperature */

export type TemperatureUnit = 'C' | 'F' | 'K';

export const TEMPERATURE_UNITS: readonly { id: TemperatureUnit; symbol: string; name: string }[] = [
  { id: 'C', symbol: '°C', name: 'Celsius' },
  { id: 'F', symbol: '°F', name: 'Fahrenheit' },
  { id: 'K', symbol: 'K', name: 'Kelvin' },
];

const KELVIN_OFFSET = dec('273.15');
const NINE_FIFTHS = dec('1.8');
const THIRTY_TWO = dec('32');

/** Exact conversion via kelvin: K = C + 273.15; C = (F − 32) × 5/9. */
export function toKelvin(value: Rational, from: TemperatureUnit): Rational {
  if (from === 'K') return value;
  const celsius = from === 'C' ? value : div(sub(value, THIRTY_TWO), NINE_FIFTHS);
  return add(celsius, KELVIN_OFFSET);
}

export function fromKelvin(kelvin: Rational, to: TemperatureUnit): Rational {
  if (to === 'K') return kelvin;
  const celsius = sub(kelvin, KELVIN_OFFSET);
  return to === 'C' ? celsius : add(mul(celsius, NINE_FIFTHS), THIRTY_TWO);
}

export function convertTemperature(
  value: Rational,
  from: TemperatureUnit,
  to: TemperatureUnit,
): Rational {
  return fromKelvin(toKelvin(value, from), to);
}

export { ONE };

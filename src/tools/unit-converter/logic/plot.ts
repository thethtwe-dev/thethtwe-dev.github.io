import { div, mul, type Rational } from '@/utils/rational';
import { AREA_UNITS, LENGTH_UNITS } from './units';

export type PlotUnit = 'ft' | 'm';

/** Common Myanmar residential plot sizes, in feet (width × length). */
export const PLOT_PRESETS: readonly { width: number; length: number }[] = [
  { width: 20, length: 60 },
  { width: 40, length: 60 },
  { width: 60, length: 80 },
  { width: 100, length: 100 },
];

function factor(units: typeof LENGTH_UNITS, id: string): Rational {
  const found = units.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`Unknown unit ${id}`);
  return found.factor;
}

export interface PlotArea {
  squareFeet: Rational;
  squareMetres: Rational;
  acres: Rational;
}

/** Exact area of a width × length plot measured in feet or metres. */
export function plotArea(width: Rational, length: Rational, unit: PlotUnit): PlotArea {
  const side = factor(LENGTH_UNITS, unit);
  const squareMetres = mul(mul(width, side), mul(length, side));
  return {
    squareMetres,
    squareFeet: div(squareMetres, factor(AREA_UNITS, 'sqft')),
    acres: div(squareMetres, factor(AREA_UNITS, 'acre')),
  };
}

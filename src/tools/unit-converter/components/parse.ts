import { isNegative, parseDecimal, type Rational } from '../logic/rational';

export interface Parsed {
  value: Rational | null;
  error: string | null;
}

/**
 * Parse a numeric field. Blank → no value and no error (results show "—"). `allowNegative`
 * is only for temperatures.
 */
export function parseField(text: string, { allowNegative = false } = {}): Parsed {
  if (text.trim() === '') return { value: null, error: null };
  const value = parseDecimal(text);
  if (!value) return { value: null, error: 'Enter a number, e.g. 1,250.5' };
  if (!allowNegative && isNegative(value))
    return { value: null, error: 'Enter a positive number.' };
  return { value, error: null };
}

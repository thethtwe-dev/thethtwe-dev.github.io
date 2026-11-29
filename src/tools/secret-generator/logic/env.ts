/** `.env` formatting helpers. */

/** POSIX-style variable name: letters, digits, underscore; not starting with a digit. */
export const ENV_VAR_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Returns an error message, or `null` when the name is valid. */
export function validateEnvVarName(name: string): string | null {
  if (name === '') return 'Enter a variable name.';
  if (!ENV_VAR_NAME_PATTERN.test(name)) {
    return 'Use letters, digits and underscores; don’t start with a digit.';
  }
  return null;
}

/**
 * Format values as `.env` lines. One value → `NAME=value`; several → `NAME_1=…`, `NAME_2=…`
 * so every key stays unique.
 */
export function toEnvLines(name: string, values: readonly string[]): string[] {
  if (values.length === 1) return values.map((value) => `${name}=${value}`);
  return values.map((value, index) => `${name}_${index + 1}=${value}`);
}

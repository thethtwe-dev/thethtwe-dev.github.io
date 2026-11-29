import { describe, expect, it } from 'vitest';

import {
  AMBIGUOUS_CHARACTERS,
  CHARSETS,
  DEFAULT_PASSWORD_OPTIONS,
  generatePassword,
  generatePasswords,
  passwordEntropyBits,
  planCharsets,
  type PasswordOptions,
} from './password';

const options = (overrides: Partial<PasswordOptions> = {}): PasswordOptions => ({
  ...DEFAULT_PASSWORD_OPTIONS,
  ...overrides,
});

const onlySets = (...keys: (keyof typeof CHARSETS)[]) => ({
  uppercase: keys.includes('uppercase'),
  lowercase: keys.includes('lowercase'),
  numbers: keys.includes('numbers'),
  symbols: keys.includes('symbols'),
});

describe('character sets', () => {
  it('match the documented sets', () => {
    expect(CHARSETS.uppercase).toHaveLength(26);
    expect(CHARSETS.lowercase).toHaveLength(26);
    expect(CHARSETS.numbers).toBe('0123456789');
    expect(CHARSETS.symbols).toBe('!@#$%^&*()-_=+[]{};:,.?');
    expect(planCharsets(DEFAULT_PASSWORD_OPTIONS).pool).toHaveLength(26 + 26 + 10 + 23);
  });
});

describe('generatePassword', () => {
  it('has the requested length and only uses enabled characters', () => {
    for (const length of [8, 20, 64, 128]) {
      const password = generatePassword(
        options({ length, charsets: onlySets('lowercase', 'numbers') }),
      );
      expect(password).toHaveLength(length);
      expect(password).toMatch(/^[a-z0-9]+$/);
    }
  });

  it('guarantees at least one character from every enabled set', () => {
    // Length 4 with 4 sets: every password must contain exactly one of each.
    for (let i = 0; i < 300; i += 1) {
      const password = generatePassword(options({ length: 4 }));
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/[0-9]/);
      expect(password).toMatch(/[!@#$%^&*()\-_=+[\]{};:,.?]/);
    }
  });

  it('places guaranteed characters in random positions (shuffled)', () => {
    const firstCharIsUpper = new Set<boolean>();
    for (let i = 0; i < 200; i += 1) {
      const password = generatePassword(options({ length: 4 }));
      firstCharIsUpper.add(/[A-Z]/.test(password.charAt(0)));
    }
    expect(firstCharIsUpper).toEqual(new Set([true, false]));
  });

  it('skips the guarantee when the length is shorter than the number of sets', () => {
    for (let i = 0; i < 50; i += 1) {
      expect(generatePassword(options({ length: 2 }))).toHaveLength(2);
    }
  });

  it('excludes ambiguous characters when asked', () => {
    const plan = planCharsets(options({ excludeAmbiguous: true }));
    for (const char of AMBIGUOUS_CHARACTERS) expect(plan.pool).not.toContain(char);
    const password = generatePassword(options({ length: 128, excludeAmbiguous: true }));
    expect(password).not.toMatch(/[0Oo1lI|]/);
  });

  it('excludes custom characters from every set', () => {
    const excludeCharacters = `"'\`/\\abc123`;
    const password = generatePasswords(options({ length: 128, excludeCharacters }), 20).join('');
    for (const char of excludeCharacters) expect(password).not.toContain(char);
  });

  it('skips sets emptied by exclusions and reports them', () => {
    const plan = planCharsets(
      options({ charsets: onlySets('lowercase', 'numbers'), excludeCharacters: '0123456789' }),
    );
    expect(plan.emptied).toEqual(['numbers']);
    expect(plan.sets.map((set) => set.key)).toEqual(['lowercase']);
    const password = generatePassword(
      options({ charsets: onlySets('lowercase', 'numbers'), excludeCharacters: '0123456789' }),
    );
    expect(password).toMatch(/^[a-z]+$/);
  });

  it('combines ambiguous and custom exclusions to empty a set', () => {
    const plan = planCharsets(
      options({
        charsets: onlySets('numbers', 'uppercase'),
        excludeAmbiguous: true,
        excludeCharacters: '23456789',
      }),
    );
    expect(plan.emptied).toEqual(['numbers']);
    expect(plan.pool).not.toContain('O');
  });

  it('throws when exclusions leave no characters, and the batch API returns []', () => {
    const empty = options({ charsets: onlySets('numbers'), excludeCharacters: '0123456789' });
    expect(planCharsets(empty).pool).toHaveLength(0);
    expect(() => generatePassword(empty)).toThrow(RangeError);
    expect(generatePasswords(empty, 5)).toEqual([]);
    expect(passwordEntropyBits(empty)).toBe(0);
  });

  it('rejects invalid lengths', () => {
    expect(() => generatePassword(options({ length: 0 }))).toThrow(RangeError);
    expect(() => generatePassword(options({ length: 10.5 }))).toThrow(RangeError);
  });
});

describe('generatePasswords', () => {
  it('returns the requested count of distinct passwords, clamped to 1–20', () => {
    const passwords = generatePasswords(DEFAULT_PASSWORD_OPTIONS, 20);
    expect(passwords).toHaveLength(20);
    expect(new Set(passwords).size).toBe(20);
    expect(generatePasswords(DEFAULT_PASSWORD_OPTIONS, 0)).toHaveLength(1);
    expect(generatePasswords(DEFAULT_PASSWORD_OPTIONS, 99)).toHaveLength(20);
  });
});

describe('passwordEntropyBits', () => {
  it('is length × log2(effective pool size)', () => {
    expect(passwordEntropyBits(options({ length: 20 }))).toBeCloseTo(20 * Math.log2(85), 6);
    expect(passwordEntropyBits(options({ length: 16, charsets: onlySets('numbers') }))).toBeCloseTo(
      16 * Math.log2(10),
      6,
    );
    // Ambiguous exclusion removes 0 O o 1 l I from the default pool (| is not in it).
    expect(passwordEntropyBits(options({ length: 20, excludeAmbiguous: true }))).toBeCloseTo(
      20 * Math.log2(79),
      6,
    );
  });
});

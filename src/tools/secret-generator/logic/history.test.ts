import { describe, expect, it } from 'vitest';

import { addToHistory, HISTORY_LIMIT, type HistoryEntry, maskSecret } from './history';

const entry = (value: string, id = value): HistoryEntry => ({
  id,
  label: 'Password',
  value,
  createdAt: 0,
});

describe('addToHistory', () => {
  it('prepends new entries newest-first', () => {
    const history = addToHistory([entry('old')], [entry('new')]);
    expect(history.map((item) => item.value)).toEqual(['new', 'old']);
  });

  it(`keeps at most ${HISTORY_LIMIT} entries`, () => {
    const many = Array.from({ length: 15 }, (_, i) => entry(`v${i}`));
    expect(addToHistory([], many)).toHaveLength(HISTORY_LIMIT);
    expect(addToHistory([], many)[0]?.value).toBe('v0');
  });

  it('skips duplicates already present or repeated in the batch', () => {
    const history = addToHistory([entry('a')], [entry('a', 'x'), entry('b'), entry('b', 'y')]);
    expect(history.map((item) => item.value)).toEqual(['b', 'a']);
  });
});

describe('maskSecret', () => {
  it('hides every character and caps the length', () => {
    expect(maskSecret('hunter2')).toBe('•••••••');
    expect(maskSecret('x'.repeat(100))).toHaveLength(24);
    expect(maskSecret('secret')).not.toContain('s');
  });
});

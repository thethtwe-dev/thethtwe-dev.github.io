import { describe, expect, it } from 'vitest';

import { formatRelative } from './time';

const NOW = Date.UTC(2026, 10, 29, 12);

describe('formatRelative', () => {
  it('chooses the largest whole unit in both directions', () => {
    expect(formatRelative(NOW - 2 * 86_400_000, NOW, 'en-US')).toBe('2 days ago');
    expect(formatRelative(NOW + 90_000, NOW, 'en-US')).toBe('in 1 minute');
    expect(formatRelative(NOW + 5 * 86_400_000, NOW, 'en-US')).toBe('in 5 days');
    expect(formatRelative(NOW - 2 * 3_600_000, NOW, 'en-US')).toBe('2 hours ago');
    expect(formatRelative(NOW + 400 * 86_400_000, NOW, 'en-US')).toBe('next year');
    expect(formatRelative(NOW, NOW, 'en-US')).toBe('now');
  });
});

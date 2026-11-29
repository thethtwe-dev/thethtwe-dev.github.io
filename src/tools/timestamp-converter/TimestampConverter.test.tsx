import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import TimestampConverter from './TimestampConverter';

afterEach(() => {
  vi.restoreAllMocks();
});

const T = String(Date.UTC(2026, 10, 29, 12) / 1000); // 2026-11-29T12:00:00Z

function setup() {
  const user = userEvent.setup();
  render(<TimestampConverter />);
  const input = () => screen.getByRole<HTMLInputElement>('textbox', { name: /timestamp or date/i });
  async function enter(value: string) {
    await user.clear(input());
    await user.type(input(), value);
  }
  const output = (label: string) =>
    within(screen.getByLabelText('Formatted timestamps')).getByText(label).nextElementSibling
      ?.textContent;
  return { user, input, enter, output };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('TimestampConverter', () => {
  it('runs a live clock that can be paused and resumed', async () => {
    const { user } = setup();
    const clock = () =>
      within(screen.getByLabelText('Current time values')).getByText('Unix milliseconds')
        .nextElementSibling?.textContent;
    expect(clock()).toMatch(/^\d{13}$/);

    await user.click(screen.getByRole('button', { name: /pause/i }));
    const frozen = clock();
    await wait(250);
    expect(clock()).toBe(frozen);

    await user.click(screen.getByRole('button', { name: /resume/i }));
    await wait(250);
    expect(clock()).not.toBe(frozen);
  });

  it('starts at "now" and converts ISO input to every format', async () => {
    const before = Math.floor(Date.now() / 1000);
    const { input, enter, output } = setup();
    const after = Math.floor(Date.now() / 1000);
    // The clock can cross a second boundary between rendering and this check.
    const initial = Number(input().value);
    expect(initial).toBeGreaterThanOrEqual(before);
    expect(initial).toBeLessThanOrEqual(after);

    await enter('2026-11-29T12:00:00.250Z');
    expect(screen.getByText('ISO 8601 (UTC)', { selector: 'p' })).toBeInTheDocument();
    expect(output('Unix seconds')).toBe(T);
    expect(output('Unix milliseconds')).toBe(`${T}250`);
    expect(output('Unix microseconds')).toBe(`${T}250000`);
    expect(output('ISO 8601 (UTC)')).toBe('2026-11-29T12:00:00.250Z');
    expect(output('SQL datetime (UTC)')).toBe('2026-11-29 12:00:00');
    expect(output('Relative')).toMatch(/ago|in /);
  });

  it('auto-detects units and allows an override for ambiguous numbers', async () => {
    const { user, enter, output } = setup();
    await enter(`${T}123`);
    expect(screen.getByText('Unix milliseconds (auto-detected · 13 digits)')).toBeInTheDocument();

    await enter('1000000');
    expect(screen.getByText(/small number, read as seconds/i)).toBeInTheDocument();
    expect(output('ISO 8601 (UTC)')).toBe('1970-01-12T13:46:40.000Z');
    await user.click(screen.getByRole('radio', { name: 'ms' }));
    expect(output('ISO 8601 (UTC)')).toBe('1970-01-01T00:16:40.000Z');
    expect(screen.queryByText(/small number/i)).not.toBeInTheDocument();
  });

  it('shows an inline error for unparseable input', async () => {
    const { enter, input } = setup();
    await enter('not a date at all');
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/not a unix timestamp, iso 8601 string/i)).toBeInTheDocument();
    expect(screen.getByText(/enter a timestamp or date above/i)).toBeInTheDocument();
  });

  it('syncs the date-time picker with the timestamp input', async () => {
    const { user, input } = setup();
    await user.click(screen.getByRole('radio', { name: 'UTC' }));
    fireEvent.change(screen.getByLabelText('Date & time'), {
      target: { value: '2026-11-29T12:00:05' },
    });
    expect(input()).toHaveValue(String(Number(T) + 5));
    expect(screen.getByLabelText('Date & time')).toHaveValue('2026-11-29T12:00:05');
  });

  it('lists default time zones and lets you add and remove zones', async () => {
    const { user, enter } = setup();
    await enter(T);
    const zones = () => screen.getByRole('list', { name: 'Time zones' });
    for (const city of [
      'UTC',
      'Yangon',
      'Singapore',
      'Tokyo',
      'London',
      'New York',
      'Los Angeles',
    ]) {
      expect(within(zones()).getAllByText(city).length).toBeGreaterThan(0);
    }
    const yangon = within(zones()).getByText('Asia/Yangon · UTC+06:30');
    expect(yangon.closest('li')).toHaveTextContent('18:30:00');

    const add = screen.getByRole('combobox', { name: /add a time zone/i });
    await user.type(add, 'Nowhere/Land{Enter}');
    expect(screen.getByText(/unknown time zone/i)).toBeInTheDocument();
    await user.clear(add);
    await user.type(add, 'Asia/Kolkata{Enter}');
    expect(within(zones()).getByText('Asia/Kolkata · UTC+05:30')).toBeInTheDocument();
    await user.type(add, 'UTC{Enter}');
    expect(screen.getByText('UTC is already in the list.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove Asia/Tokyo' }));
    expect(within(zones()).queryByText(/Asia\/Tokyo/)).not.toBeInTheDocument();
  });

  it('computes the difference between two timestamps', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('tab', { name: 'Difference' }));
    expect(screen.getByText('B is 7d 0h 0m 0s after A')).toBeInTheDocument();

    const a = screen.getByRole('textbox', { name: 'Timestamp A' });
    const b = screen.getByRole('textbox', { name: 'Timestamp B' });
    await user.clear(a);
    await user.type(a, '2026-11-29T00:00:00Z');
    await user.clear(b);
    await user.type(b, '2026-11-30T02:03:04.250Z');
    expect(screen.getByText('B is 1d 2h 3m 4s 250ms after A')).toBeInTheDocument();
    const totals = screen.getByLabelText('Difference totals');
    expect(within(totals).getByText('93784.25')).toBeInTheDocument();
    expect(within(totals).getByText('93784250')).toBeInTheDocument();
  });

  it('never writes inputs to web storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { enter } = setup();
    await enter('2026-11-29T12:00:00Z');
    expect(setItem).not.toHaveBeenCalled();
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });
});

import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import SecretGenerator from './SecretGenerator';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Values currently shown in a tab's output list. */
function outputValues(itemLabel: string): string[] {
  const list = screen.getByRole('list', { name: `Generated ${itemLabel} values` });
  return within(list)
    .getAllByRole('listitem')
    .map((item) => item.querySelector('code')?.textContent ?? '');
}

function firstOutput(itemLabel: string): string {
  const [value] = outputValues(itemLabel);
  if (value === undefined) throw new Error(`no ${itemLabel} output`);
  return value;
}

const historyToggle = () => screen.getByRole('button', { name: /session history/i });

function setup() {
  const user = userEvent.setup();
  render(<SecretGenerator />);
  return user;
}

describe('SecretGenerator', () => {
  it('opens on the Password tab with one 20-character password', () => {
    setup();
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    expect(screen.getByRole('tab', { name: /password/i })).toHaveAttribute('aria-selected', 'true');
    expect(outputValues('password')).toHaveLength(1);
    expect(firstOutput('password')).toHaveLength(20);
    expect(screen.getByRole('meter', { name: /strength/i })).toHaveAccessibleName('Strength');
  });

  it('switches between all four tabs and keeps each tab’s state', async () => {
    const user = setup();
    const password = firstOutput('password');

    await user.click(screen.getByRole('tab', { name: /passphrase/i }));
    expect(firstOutput('passphrase').split('-')).toHaveLength(5);

    await user.click(screen.getByRole('tab', { name: /api key/i }));
    expect(firstOutput('API key')).toMatch(/^[0-9A-Za-z]{43}$/);

    await user.click(screen.getByRole('tab', { name: /token/i }));
    expect(firstOutput('JWT secret')).toMatch(/^[A-Za-z0-9_-]{43}$/);

    await user.click(screen.getByRole('tab', { name: /password/i }));
    expect(firstOutput('password')).toBe(password);
  });

  it('regenerates with the button and the R shortcut, but not while typing', async () => {
    const user = setup();
    const first = firstOutput('password');

    await user.click(screen.getByRole('button', { name: /regenerate/i }));
    const second = firstOutput('password');
    expect(second).not.toBe(first);
    expect(historyToggle()).toHaveTextContent(/Session history\s*1/);

    await user.click(document.body);
    await user.keyboard('r');
    const third = firstOutput('password');
    expect(third).not.toBe(second);
    expect(historyToggle()).toHaveTextContent(/Session history\s*2/);

    // Typing "r" in a text field must not regenerate (the exclusion changes it instead).
    await user.click(screen.getByRole('switch', { name: /symbols/i }));
    const beforeTyping = firstOutput('password');
    await user.keyboard('{Meta>}r{/Meta}');
    expect(firstOutput('password')).toBe(beforeTyping);
    await user.type(screen.getByRole('textbox', { name: /exclude characters/i }), 'r');
    expect(historyToggle()).toHaveTextContent(/Session history\s*2/);
    expect(firstOutput('password')).not.toMatch(/r/);
  });

  it('generates bulk output with per-item copy and Copy all', () => {
    setup();
    // jsdom doesn't move range inputs on arrow keys; set the value directly.
    fireEvent.change(screen.getByRole('slider', { name: /quantity/i }), { target: { value: '3' } });
    const values = outputValues('password');
    expect(values).toHaveLength(3);
    expect(new Set(values).size).toBe(3);
    expect(screen.getAllByRole('button', { name: /^copy password \d$/i })).toHaveLength(3);
    expect(screen.getByRole('button', { name: /copy all/i })).toBeInTheDocument();
  });

  it('never lets every character set be switched off', async () => {
    const user = setup();
    await user.click(screen.getByRole('switch', { name: 'Uppercase' }));
    await user.click(screen.getByRole('switch', { name: 'Lowercase' }));
    await user.click(screen.getByRole('switch', { name: 'Numbers' }));
    expect(screen.getByRole('switch', { name: 'Symbols' })).toBeDisabled();
    expect(screen.getByText(/at least one character set must stay on/i)).toBeInTheDocument();
    expect(firstOutput('password')).toMatch(/^[!@#$%^&*()\-_=+[\]{};:,.?]{20}$/);
  });

  it('shows an inline error when exclusions empty every enabled set', async () => {
    const user = setup();
    await user.click(screen.getByRole('switch', { name: 'Uppercase' }));
    await user.click(screen.getByRole('switch', { name: 'Lowercase' }));
    await user.click(screen.getByRole('switch', { name: 'Symbols' }));
    await user.type(screen.getByRole('textbox', { name: /exclude characters/i }), '0123456789');
    expect(screen.getByRole('alert')).toHaveTextContent(/no characters left/i);
    expect(screen.getByRole('button', { name: /regenerate/i })).toBeDisabled();
  });

  it('formats API keys with a prefix preset and .env output', async () => {
    const user = setup();
    await user.click(screen.getByRole('tab', { name: /api key/i }));
    await user.click(screen.getByRole('button', { name: 'sk_live_' }));
    expect(firstOutput('API key')).toMatch(/^sk_live_[0-9A-Za-z]{43}$/);

    await user.click(screen.getByRole('radio', { name: 'Hex' }));
    await user.click(screen.getByRole('radio', { name: '128-bit' }));
    expect(firstOutput('API key')).toMatch(/^sk_live_[0-9a-f]{32}$/);

    await user.click(screen.getByRole('switch', { name: /\.env format/i }));
    expect(firstOutput('API key')).toMatch(/^API_KEY=sk_live_[0-9a-f]{32}$/);

    const name = screen.getByRole('textbox', { name: /variable name/i });
    await user.clear(name);
    await user.type(name, '9BAD');
    expect(screen.getByRole('alert')).toHaveTextContent(/don’t start with a digit/i);
  });

  it('generates UUID v7 tokens without a strength rating', async () => {
    const user = setup();
    await user.click(screen.getByRole('tab', { name: /token/i }));
    await user.click(screen.getByRole('radio', { name: /^UUID v7/ }));
    expect(firstOutput('UUID v7')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(screen.queryByRole('meter', { name: /strength/i })).not.toBeInTheDocument();
  });

  it('keeps session history masked by default, reveals on request, and clears it', async () => {
    const user = setup();
    await user.click(screen.getByRole('button', { name: /regenerate/i }));
    const value = firstOutput('password');

    await user.click(historyToggle());
    const entries = screen.getByRole('list', { name: /history entries/i });
    expect(within(entries).getAllByRole('listitem')).toHaveLength(1);
    expect(within(entries).queryByText(value)).not.toBeInTheDocument();
    expect(within(entries).getByText('Hidden value')).toBeInTheDocument();

    await user.click(screen.getByRole('switch', { name: /reveal values/i }));
    expect(within(entries).getByText(value)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear history/i }));
    expect(screen.queryByRole('list', { name: /history entries/i })).not.toBeInTheDocument();
    expect(screen.getByText(/nothing yet/i)).toBeInTheDocument();
    expect(historyToggle()).toHaveTextContent(/Session history\s*0/);
  });

  it('caps session history at 10 entries', async () => {
    const user = setup();
    const regenerate = screen.getByRole('button', { name: /regenerate/i });
    for (let i = 0; i < 12; i += 1) await user.click(regenerate);
    expect(historyToggle()).toHaveTextContent(/Session history\s*10/);
  });

  it('never writes generated values to web storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const user = setup();
    await user.click(screen.getByRole('button', { name: /regenerate/i }));
    await user.click(screen.getByRole('button', { name: /^copy password$/i }));
    for (const tab of [/passphrase/i, /api key/i, /token/i]) {
      await user.click(screen.getByRole('tab', { name: tab }));
      await user.keyboard('r');
    }
    await user.click(historyToggle());
    expect(historyToggle()).toHaveTextContent(/Session history\s*4/);
    expect(setItem).not.toHaveBeenCalled();
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });
});

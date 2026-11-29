import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ThemeToggle } from '@/components/layout/ThemeToggle';

import { THEME_STORAGE_KEY } from './theme';
import { ThemeProvider } from './ThemeProvider';

function renderToggle() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );
}

describe('ThemeProvider', () => {
  it('defaults to dark when nothing is stored', () => {
    renderToggle();
    expect(document.documentElement).toHaveClass('dark');
    expect(screen.getByRole('button', { name: /theme: dark/i })).toBeInTheDocument();
  });

  it('restores a stored preference', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    renderToggle();
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('cycles dark → light → system → dark and persists the choice', async () => {
    const user = userEvent.setup();
    renderToggle();
    const toggle = () => screen.getByRole('button', { name: /^theme:/i });

    await user.click(toggle());
    expect(document.documentElement).not.toHaveClass('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    // `system` follows matchMedia, which the test setup mocks as "prefers light".
    await user.click(toggle());
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');
    expect(document.documentElement).not.toHaveClass('dark');

    await user.click(toggle());
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement).toHaveClass('dark');
  });
});

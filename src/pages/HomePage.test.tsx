import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { TOOL_CATEGORY_LIST } from '@/tools/categories';

import { HomePage } from './HomePage';

function renderHome(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <HomePage />
    </MemoryRouter>,
  );
}

describe('HomePage', () => {
  it('renders the hero, search and the coming-soon state while the registry is empty', () => {
    renderHome();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/stay in your browser/i);
    expect(screen.getByRole('searchbox', { name: /search tools/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /first tools are on their way/i })).toBeVisible();
    for (const category of TOOL_CATEGORY_LIST) {
      expect(screen.getByRole('heading', { name: category.label })).toBeInTheDocument();
    }
  });

  it('keeps every keystroke when typing quickly into search', async () => {
    const user = userEvent.setup();
    renderHome();
    const search = screen.getByRole('searchbox', { name: /search tools/i });
    await user.type(search, 'json formatter');
    expect(search).toHaveValue('json formatter');
  });

  it('marks the selected category filter as pressed', async () => {
    const user = userEvent.setup();
    renderHome('/?category=formatting');
    const filters = screen.getByRole('group', { name: /filter by category/i });
    expect(filters.querySelector('[aria-pressed="true"]')).toHaveTextContent(/formatting/i);

    await user.click(screen.getByRole('button', { name: /^all/i }));
    expect(screen.getByRole('button', { name: /^all/i })).toHaveAttribute('aria-pressed', 'true');
  });
});

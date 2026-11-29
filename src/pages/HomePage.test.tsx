import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { toolRegistry } from '@/tools/registry';

import { HomePage } from './HomePage';

function renderHome(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <HomePage />
    </MemoryRouter>,
  );
}

describe('HomePage', () => {
  it('renders the hero, search and a card linking to every registered tool', () => {
    renderHome();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Fast web tools that stay in your browser.',
    );
    expect(screen.getByText(/everyday tasks and development/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^files & media/i })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: /search tools/i })).toBeInTheDocument();
    for (const tool of toolRegistry) {
      expect(screen.getByRole('link', { name: new RegExp(tool.name) })).toHaveAttribute(
        'href',
        `/tools/${tool.slug}`,
      );
    }
  });

  it('keeps every keystroke when typing quickly into search', async () => {
    const user = userEvent.setup();
    renderHome();
    const search = screen.getByRole('searchbox', { name: /search tools/i });
    await user.type(search, 'json formatter');
    expect(search).toHaveValue('json formatter');
  });

  it('filters by search keyword and shows a reset when nothing matches', async () => {
    const user = userEvent.setup();
    renderHome();
    const search = screen.getByRole('searchbox', { name: /search tools/i });

    await user.type(search, 'webhook');
    expect(screen.getByRole('link', { name: /secret generator/i })).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'no-such-tool');
    expect(screen.getByRole('heading', { name: /no tools match/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(search).toHaveValue('');
    expect(screen.getByRole('link', { name: /secret generator/i })).toBeInTheDocument();
  });

  it('marks the selected category filter as pressed', async () => {
    const user = userEvent.setup();
    renderHome('/?category=formatting');
    const filters = screen.getByRole('group', { name: /filter by category/i });
    expect(filters.querySelector('[aria-pressed="true"]')).toHaveTextContent(/formatting/i);
    expect(screen.queryByRole('link', { name: /secret generator/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^all/i }));
    expect(screen.getByRole('button', { name: /^all/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: /secret generator/i })).toBeInTheDocument();
  });
});

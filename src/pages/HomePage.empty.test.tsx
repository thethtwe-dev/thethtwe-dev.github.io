import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { TOOL_CATEGORY_LIST } from '@/tools/categories';
import type * as Registry from '@/tools/registry';

import { HomePage } from './HomePage';

vi.mock('@/tools/registry', async (importOriginal) => ({
  ...(await importOriginal<typeof Registry>()),
  toolRegistry: [],
}));

describe('HomePage with an empty registry', () => {
  it('shows the coming-soon state with every planned category', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /first tools are on their way/i })).toBeVisible();
    for (const category of TOOL_CATEGORY_LIST) {
      expect(screen.getByRole('heading', { name: category.label })).toBeInTheDocument();
    }
  });
});

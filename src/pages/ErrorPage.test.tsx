import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ErrorPage } from './ErrorPage';

function Broken(): never {
  throw new Error('Failed to fetch dynamically imported module');
}

function renderError() {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const router = createMemoryRouter([
    { path: '/', element: <Broken />, errorElement: <ErrorPage /> },
  ]);
  render(<RouterProvider router={router} />);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ErrorPage', () => {
  it('suggests a reload when online', () => {
    renderError();
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByText(/reloading usually fixes it/)).toBeInTheDocument();
  });

  it('explains offline availability when the browser is offline', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    renderError();
    expect(screen.getByRole('heading', { name: 'You’re offline' })).toBeInTheDocument();
    expect(screen.getByText(/hasn’t been opened on this device yet/)).toBeInTheDocument();
  });
});

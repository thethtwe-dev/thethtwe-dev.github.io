import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import ColorTools from './ColorTools';

function format(label: string): string {
  const term = screen.getByText(label, { selector: 'dt' });
  return term.nextElementSibling?.querySelector('code')?.textContent ?? '';
}

describe('ColorTools — converter', () => {
  it('shows #10b981 in every format', () => {
    render(<ColorTools />);
    expect(format('HEX')).toBe('#10b981');
    expect(format('RGB')).toBe('rgb(16 185 129)');
    expect(format('HSL')).toBe('hsl(160.1 84.1% 39.4%)');
    expect(format('OKLCH')).toBe('oklch(0.69587 0.14907 162.48)');
    expect(format('Flutter')).toBe('Color(0xFF10B981)');
    expect(format('CSS variable')).toBe('--color-brand: #10b981;');
  });

  it('parses typed colours (with alpha) and flags invalid input', async () => {
    const user = userEvent.setup();
    render(<ColorTools />);
    const panel = screen.getByRole('tabpanel', { name: /converter/i });
    const input = within(panel).getByLabelText('Colour');
    await user.clear(input);
    await user.type(input, 'Color(0x803B82F6)');
    expect(format('HEX')).toBe('#3b82f680');
    expect(format('RGB')).toBe('rgb(59 130 246 / 50.2%)');
    expect(within(panel).getByRole('slider', { name: /alpha/i })).toHaveValue('50');

    await user.type(input, 'zz');
    expect(within(panel).getByText(/use hex, rgb\(\), hsl\(\)/i)).toBeInTheDocument();
    expect(format('HEX')).toBe('#3b82f680'); // keeps the last valid colour
  });

  it('picks a random colour with the Web Crypto API', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      if (array instanceof Uint8Array) array.set([0x12, 0x34, 0x56]);
      return array;
    });
    render(<ColorTools />);
    await user.click(screen.getByRole('button', { name: 'Random' }));
    expect(random).toHaveBeenCalled();
    expect(format('HEX')).toBe('#123456');
    expect(screen.getByLabelText('Colour')).toHaveValue('#123456');
  });
});

describe('ColorTools — palette and contrast', () => {
  it('builds an 11-step scale containing the colour and exports it', async () => {
    const user = userEvent.setup();
    render(<ColorTools />);
    await user.click(screen.getByRole('tab', { name: /palette/i }));
    const panel = screen.getByRole('tabpanel', { name: /palette/i });
    const shades = within(panel).getAllByRole('button', { name: /^Copy \d+ #/ });
    expect(shades).toHaveLength(11);
    expect(
      shades.filter((button) =>
        (button.getAttribute('aria-label') ?? '').includes('(your colour)'),
      ),
    ).toHaveLength(1);

    await user.click(within(panel).getByRole('button', { name: /copy as tailwind v4 @theme/i }));
    expect(await navigator.clipboard.readText()).toMatch(
      /^@theme \{\n {2}--color-brand-50: oklch\(/,
    );
    await user.click(shades[0] ?? document.body);
    expect(within(panel).getByText('Copied!')).toBeInTheDocument();
  });

  it('checks WCAG contrast and applies the nearest passing colour', async () => {
    const user = userEvent.setup();
    render(<ColorTools />);
    await user.click(screen.getByRole('tab', { name: /contrast/i }));
    const panel = screen.getByRole('tabpanel', { name: /contrast/i });
    const results = within(panel).getByRole('list', { name: 'WCAG results' });
    expect(within(panel).getByRole('status', { name: 'Contrast ratio' })).toHaveTextContent(
      '2.53 : 1',
    );
    expect(within(results).getAllByText('Fail')).toHaveLength(4);

    await user.click(within(panel).getByRole('button', { name: 'Apply' }));
    const ratio = Number(
      within(panel).getByRole('status', { name: 'Contrast ratio' }).textContent.split(' ')[0],
    );
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(within(results).getAllByText('Pass').length).toBeGreaterThanOrEqual(2);
    expect(within(panel).queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Swap' }));
    expect(within(panel).getByLabelText('Text (foreground)')).toHaveValue('#ffffff');
  });
});

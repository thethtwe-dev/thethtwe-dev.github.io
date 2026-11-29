import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import UnitConverter from './UnitConverter';

function row(container: HTMLElement, label: RegExp | string): HTMLElement {
  const term = within(container).getByText(label, { selector: 'dt' });
  const parent = term.parentElement;
  if (!parent) throw new Error('row not found');
  return parent;
}

describe('UnitConverter — gold', () => {
  it('converts 1 ကျပ် 8 ပဲ ↔ 24.909 g both ways and prices it', async () => {
    const user = userEvent.setup();
    render(<UnitConverter />);
    const panel = screen.getByRole('tabpanel', { name: /gold/i });

    expect(within(panel).getByLabelText('Grams (g)')).toHaveValue('24.909');
    expect(within(panel).getByRole('status', { name: 'Weight summary' })).toHaveTextContent(
      '1 ကျပ် 8 ပဲ 0 ရွေး = 24.909 g = 1.5 kyattha',
    );

    const grams = within(panel).getByLabelText('Grams (g)');
    await user.clear(grams);
    await user.type(grams, '16.606');
    expect(within(panel).getByLabelText('ကျပ် Kyat')).toHaveValue('1');
    expect(within(panel).getByLabelText('ပဲ Pe')).toHaveValue('0');
    expect(within(panel).getByLabelText('ရွေး Yway')).toHaveValue('0');

    await user.click(within(panel).getByRole('radio', { name: /traditional mass/i }));
    expect(within(panel).getByLabelText('ရွေး Yway')).toHaveValue('2.17');

    await user.click(within(panel).getByRole('radio', { name: /gold market standard/i }));
    const pe = within(panel).getByLabelText('ပဲ Pe');
    await user.clear(pe);
    await user.type(pe, '8');
    await user.type(within(panel).getByLabelText('Price per kyattha (MMK)'), '4,500,000');
    expect(row(panel, 'Total value')).toHaveTextContent('6,750,000 MMK');
    expect(row(panel, 'Per pe')).toHaveTextContent('281,250 MMK');
    expect(row(panel, 'Per yway')).toHaveTextContent('35,156.25 MMK');
    expect(row(panel, 'Per gram')).toHaveTextContent('270,986.39 MMK');
  });

  it('accepts Myanmar digits and flags invalid input', async () => {
    const user = userEvent.setup();
    render(<UnitConverter />);
    const panel = screen.getByRole('tabpanel', { name: /gold/i });
    const kyat = within(panel).getByLabelText('ကျပ် Kyat');
    await user.clear(kyat);
    await user.type(kyat, '၂');
    expect(within(panel).getByLabelText('Grams (g)')).toHaveValue('41.515');
    await user.type(kyat, 'x');
    expect(within(panel).getByText('Enter a number, e.g. 1,250.5')).toBeInTheDocument();
  });
});

describe('UnitConverter — other categories', () => {
  it('computes plot areas from presets and converts area units', async () => {
    const user = userEvent.setup();
    render(<UnitConverter />);
    await user.click(screen.getByRole('tab', { name: /area/i }));
    const panel = screen.getByRole('tabpanel', { name: /area/i });
    const plot = within(panel).getAllByRole('definition')[0]?.closest('dl');
    if (!plot) throw new Error('plot results missing');
    expect(row(plot, /square feet/i)).toHaveTextContent('2,400');
    expect(row(plot, /acres/i)).toHaveTextContent('0.05509641873');

    await user.click(within(panel).getByRole('button', { name: '20 × 60 ft' }));
    expect(row(plot, /square feet/i)).toHaveTextContent('1,200');
    expect(row(plot, /square metres/i)).toHaveTextContent('111.483648');

    await user.click(within(row(plot, /acres/i)).getByRole('button', { name: /copy/i }));
    expect(await navigator.clipboard.readText()).toBe('0.02754820937');
  });

  it('validates temperatures against absolute zero', async () => {
    const user = userEvent.setup();
    render(<UnitConverter />);
    await user.click(screen.getByRole('tab', { name: 'Temperature' }));
    const panel = screen.getByRole('tabpanel', { name: 'Temperature' });
    const input = within(panel).getByLabelText('Temperature');
    await user.clear(input);
    await user.type(input, '100');
    expect(row(panel, /fahrenheit/i)).toHaveTextContent('212 °F');
    expect(row(panel, /kelvin/i)).toHaveTextContent('373.15 K');
    await user.clear(input);
    await user.type(input, '-300');
    expect(within(panel).getByText(/below absolute zero/i)).toBeInTheDocument();
    expect(row(panel, /fahrenheit/i)).toHaveTextContent('—');
  });

  it('separates decimal and binary data units', async () => {
    const user = userEvent.setup();
    render(<UnitConverter />);
    await user.click(screen.getByRole('tab', { name: 'Data' }));
    const panel = screen.getByRole('tabpanel', { name: 'Data' });
    expect(row(panel, /megabyte/i)).toHaveTextContent('1,000');
    expect(row(panel, /mebibyte/i)).toHaveTextContent('953.6743164');
    expect(row(panel, /gibibyte/i)).toHaveTextContent('0.9313225746');
    await user.selectOptions(within(panel).getByLabelText('From unit'), 'TiB');
    expect(row(panel, /^byte/i)).toHaveTextContent('1,099,511,627,776');
  });
});

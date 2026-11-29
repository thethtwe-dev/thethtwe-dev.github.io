import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import PercentageCalculator from './PercentageCalculator';

const result = (title: string) => screen.getByRole('status', { name: `${title} result` });
const card = (title: string) => screen.getByRole('region', { name: title });

describe('PercentageCalculator', () => {
  it('shows a worked example with its formula in every mode', () => {
    render(<PercentageCalculator />);
    expect(result('Percent of a number')).toHaveTextContent('37,500');
    expect(result('Percent of a number')).toHaveTextContent('250,000 × 15 ÷ 100 = 37,500');
    expect(result('Percentage ratio')).toHaveTextContent('22.5%');
    expect(result('Percentage change')).toHaveTextContent('25%');
    expect(within(result('Percentage change')).getByText('Increase')).toBeInTheDocument();
    expect(result('Percentage change')).toHaveTextContent('Difference (B − A)300');
    expect(result('Add or subtract a percentage')).toHaveTextContent('225,000');
    expect(result('Add or subtract a percentage')).toHaveTextContent('Amount saved25,000');
    expect(result('Find the original amount')).toHaveTextContent('100,000');
    expect(result('Find the original amount')).toHaveTextContent(
      '105,000 ÷ (1 + 5 ÷ 100) = 100,000',
    );
  });

  it('accepts Myanmar digits', async () => {
    const user = userEvent.setup();
    render(<PercentageCalculator />);
    const reverse = card('Find the original amount');
    const final = within(reverse).getByLabelText('Final amount');
    await user.clear(final);
    await user.type(final, '၂၁၀၀၀၀');
    const percent = within(reverse).getByLabelText('Percentage (%)');
    await user.clear(percent);
    await user.type(percent, '၅');
    expect(result('Find the original amount')).toHaveTextContent('200,000');
    expect(result('Find the original amount')).toHaveTextContent('Tax / markup included10,000');
  });

  it('shows decreases with a badge and a negative difference', async () => {
    const user = userEvent.setup();
    render(<PercentageCalculator />);
    const change = card('Percentage change');
    const from = within(change).getByLabelText('From (A)');
    const to = within(change).getByLabelText('To (B)');
    await user.clear(from);
    await user.type(from, '80000');
    await user.clear(to);
    await user.type(to, '68000');
    expect(result('Percentage change')).toHaveTextContent('−15%');
    expect(within(result('Percentage change')).getByText('Decrease')).toBeInTheDocument();
    expect(result('Percentage change')).toHaveTextContent('−12,000');
  });

  it('guards the −100% reverse case and invalid input', async () => {
    const user = userEvent.setup();
    render(<PercentageCalculator />);
    const reverse = card('Find the original amount');
    await user.click(within(reverse).getByRole('radio', { name: /subtract/i }));
    const percent = within(reverse).getByLabelText('Percentage (%)');
    await user.clear(percent);
    await user.type(percent, '100');
    expect(result('Find the original amount')).toHaveTextContent(
      'A 100% discount leaves nothing, so the original amount can’t be found.',
    );

    const of = card('Percent of a number');
    const base = within(of).getByLabelText('Of');
    await user.clear(base);
    await user.type(base, 'abc');
    expect(within(of).getByText(/enter a number, e\.g\./i)).toBeInTheDocument();
    expect(result('Percent of a number')).toHaveTextContent('Fix the highlighted field');
  });

  it('copies the plain result', async () => {
    const user = userEvent.setup();
    render(<PercentageCalculator />);
    await user.click(
      within(result('Percent of a number')).getByRole('button', { name: /copy result/i }),
    );
    expect(await navigator.clipboard.readText()).toBe('37500');
    await user.click(
      within(result('Percentage ratio')).getByRole('button', { name: /copy percentage/i }),
    );
    expect(await navigator.clipboard.readText()).toBe('22.5%');
  });
});

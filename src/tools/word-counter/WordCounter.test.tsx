import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { downloadText } from '@/utils/download';

import { SAMPLE_TEXT } from './logic/sample';
import WordCounter from './WordCounter';

vi.mock('@/utils/download', () => ({ downloadText: vi.fn() }));

function stat(label: string): string {
  const term = screen.getByText(label, { selector: 'dt' });
  return term.nextElementSibling?.textContent ?? '';
}

describe('WordCounter', () => {
  it('updates statistics live while typing', async () => {
    const user = userEvent.setup();
    render(<WordCounter />);
    expect(stat('Words')).toBe('0');

    await user.type(screen.getByLabelText('Text'), 'Hello world. Café time!');
    await waitFor(() => {
      expect(stat('Words')).toBe('4');
    });
    expect(stat('Characters')).toBe('23');
    expect(stat('Characters (no spaces)')).toBe('20');
    expect(stat('Sentences')).toBe('2');
    expect(stat('UTF-8 size')).toBe('24 B');
  });

  it('cleans text with status feedback and undoes step by step', async () => {
    const user = userEvent.setup();
    render(<WordCounter />);
    const editor = screen.getByLabelText('Text');
    const undoButton = screen.getByRole('button', { name: 'Undo' });
    expect(undoButton).toHaveAttribute('aria-disabled', 'true');

    await user.click(screen.getByRole('button', { name: /load sample/i }));
    expect(editor).toHaveValue(SAMPLE_TEXT);

    await user.click(screen.getByRole('button', { name: 'Remove duplicate lines' }));
    expect(screen.getByRole('status', { name: 'Last action' })).toHaveTextContent(
      'Removed 1 duplicate line',
    );
    expect((editor as HTMLTextAreaElement).value.match(/^apple$/gm)).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Strip HTML tags' }));
    expect(screen.getByRole('status', { name: 'Last action' })).toHaveTextContent(
      'Removed 2 HTML tags',
    );
    expect(editor).not.toHaveValue(expect.stringContaining('<b>') as string);

    await user.click(screen.getByRole('button', { name: 'UPPERCASE' }));
    expect(screen.getByRole('status', { name: 'Last action' })).toHaveTextContent(
      'Converted to UPPERCASE',
    );
    expect((editor as HTMLTextAreaElement).value).toMatch(/^PRIVACY-FIRST TOOLS/);

    await user.click(undoButton);
    expect(screen.getByRole('status', { name: 'Last action' })).toHaveTextContent(
      'Undid “UPPERCASE”',
    );
    await user.click(undoButton);
    await user.click(undoButton);
    expect(editor).toHaveValue(SAMPLE_TEXT);
    await user.click(undoButton);
    expect(editor).toHaveValue('');
    expect(undoButton).toHaveAttribute('aria-disabled', 'true');
  });

  it('converts to programming cases line by line', async () => {
    const user = userEvent.setup();
    render(<WordCounter />);
    const editor = screen.getByLabelText('Text');
    await user.type(editor, 'first name{Enter}Last Login Date');
    await user.click(screen.getByRole('button', { name: 'snake_case' }));
    expect(editor).toHaveValue('first_name\nlast_login_date');
    await user.click(screen.getByRole('button', { name: 'snake_case' }));
    expect(screen.getByRole('status', { name: 'Last action' })).toHaveTextContent(
      'Already snake_case',
    );
  });

  it('copies and downloads the text, and clears it', async () => {
    const user = userEvent.setup();
    render(<WordCounter />);
    await user.type(screen.getByLabelText('Text'), 'Some text');

    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await navigator.clipboard.readText()).toBe('Some text');

    await user.click(screen.getByRole('button', { name: '.txt' }));
    expect(downloadText).toHaveBeenCalledWith('Some text', 'text.txt');

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText('Text')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Remove empty lines' })).toBeDisabled();
  });

  it('ranks top words, optionally including common words', async () => {
    const user = userEvent.setup();
    render(<WordCounter />);
    await user.type(screen.getByLabelText('Text'), 'the cat and the cat and the dog');
    await user.click(screen.getByText('Top words'));

    const table = await screen.findByRole('table');
    await waitFor(() => {
      expect(within(table).getAllByRole('row')[1]).toHaveTextContent(/cat\s*2/);
    });
    await user.click(screen.getByRole('switch', { name: /ignore common english words/i }));
    expect(within(table).getAllByRole('row')[1]).toHaveTextContent(/the\s*3/);
  });
});

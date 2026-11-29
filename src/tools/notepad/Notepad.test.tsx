import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadText } from '@/utils/download';

import { NOTES_KEY, SETTINGS_KEY } from './logic/storage';
import Notepad from './Notepad';

vi.mock('@/utils/download', () => ({ downloadText: vi.fn() }));

beforeEach(() => {
  vi.mocked(downloadText).mockClear();
});

const editor = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: /^Note text:/ });
const tabList = () => screen.getByRole('list', { name: 'Open notes' });
const tabTitles = () =>
  within(tabList())
    .getAllByRole('listitem')
    .map((item) => item.querySelector('button')?.textContent);

function stored(): { notes: { title: string; text: string }[]; activeIndex: number } | null {
  const raw = localStorage.getItem(NOTES_KEY);
  return raw === null ? null : (JSON.parse(raw) as ReturnType<typeof stored>);
}

describe('Notepad', () => {
  it('starts with Untitled 1 and tracks the caret, counts and local saving', async () => {
    const user = userEvent.setup();
    render(<Notepad />);
    expect(tabTitles()).toEqual(['Untitled 1']);
    expect(screen.getByText('Ln 1, Col 1')).toBeInTheDocument();

    await user.type(editor(), 'Hello world{Enter}second line');
    expect(screen.getByText('Ln 2, Col 12')).toBeInTheDocument();
    expect(screen.getByText('4 words')).toBeInTheDocument();
    expect(screen.getByText('2 lines')).toBeInTheDocument();
    expect(screen.getByText('LF')).toBeInTheDocument();
    expect(screen.getByText('UTF-8')).toBeInTheDocument();
    expect(screen.getByText('Saved locally')).toBeInTheDocument();
    await waitFor(() => {
      expect(stored()?.notes).toEqual([
        { title: 'Untitled 1', text: 'Hello world\nsecond line', eol: 'lf' },
      ]);
    });
  });

  it('restores saved tabs, and starts fresh when the stored data is corrupted', () => {
    localStorage.setItem(
      NOTES_KEY,
      JSON.stringify({
        version: 1,
        activeIndex: 1,
        notes: [
          { title: 'Groceries', text: 'milk', eol: 'lf' },
          { title: 'Ideas', text: 'ship it', eol: 'lf' },
        ],
      }),
    );
    const { unmount } = render(<Notepad />);
    expect(tabTitles()).toEqual(['Groceries', 'Ideas']);
    expect(editor()).toHaveValue('ship it');
    unmount();

    localStorage.setItem(NOTES_KEY, '{not json');
    render(<Notepad />);
    expect(tabTitles()).toEqual(['Untitled 1']);
    expect(editor()).toHaveValue('');
  });

  it('adds, renames and closes tabs, confirming before discarding text', async () => {
    const user = userEvent.setup();
    render(<Notepad />);
    await user.click(screen.getByRole('button', { name: 'New note' }));
    expect(tabTitles()).toEqual(['Untitled 1', 'Untitled 2']);

    await user.click(screen.getByRole('button', { name: 'Rename Untitled 2' }));
    const nameField = screen.getByRole('textbox', { name: 'Rename Untitled 2' });
    await user.clear(nameField);
    await user.type(nameField, 'Todo{Enter}');
    expect(tabTitles()).toEqual(['Untitled 1', 'Todo']);

    await user.type(editor(), 'buy milk');
    await user.click(screen.getByRole('button', { name: 'Close Todo' }));
    expect(tabTitles()).toEqual(['Untitled 1', 'Todo']); // armed, not closed
    await user.click(screen.getByRole('button', { name: 'Discard unsaved text and close Todo' }));
    expect(tabTitles()).toEqual(['Untitled 1']);

    await user.click(screen.getByRole('button', { name: 'Close Untitled 1' })); // empty: closes at once
    expect(tabTitles()).toEqual(['Untitled 1']);
  });

  it('finds, steps through and replaces matches', async () => {
    const user = userEvent.setup();
    render(<Notepad />);
    await user.type(editor(), 'cat Cat concat cat');
    await user.keyboard('{Control>}f{/Control}');
    const find = screen.getByRole('searchbox', { name: 'Find' });
    expect(find).toHaveFocus();
    await user.type(find, 'cat');
    const status = within(screen.getByRole('search')).getByRole('status');
    expect(status).toHaveTextContent('Match 1 of 4'); // caret at the end wraps to the first

    await user.click(screen.getByRole('button', { name: 'Whole word' }));
    expect(status).toHaveTextContent('of 3');
    await user.click(screen.getByRole('button', { name: 'Match case' }));
    expect(status).toHaveTextContent('Match 1 of 2');

    await user.click(screen.getByRole('button', { name: 'Next match' }));
    expect(status).toHaveTextContent('Match 1 of 2');
    await user.click(screen.getByRole('button', { name: 'Next match' }));
    expect(status).toHaveTextContent('Match 2 of 2');
    expect(screen.getByTestId('find-highlight').querySelector('mark')).toHaveTextContent('cat');

    await user.type(screen.getByRole('textbox', { name: 'Replace with' }), 'dog');
    await user.click(screen.getByRole('button', { name: 'Replace' }));
    expect(editor()).toHaveValue('cat Cat concat dog');

    await user.click(screen.getByRole('button', { name: 'Match case' }));
    await user.click(screen.getByRole('button', { name: 'Replace all' }));
    expect(editor()).toHaveValue('dog dog concat dog');
    expect(status).toHaveTextContent('No matches');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
    expect(editor()).toHaveFocus();
  });

  it('stops writing when auto-save is off and can delete the stored copy', async () => {
    const user = userEvent.setup();
    render(<Notepad />);
    await user.type(editor(), 'draft');
    await waitFor(() => {
      expect(stored()?.notes[0]?.text).toBe('draft');
    });

    await user.click(screen.getByRole('switch', { name: 'Auto-save in browser' }));
    expect(screen.getByText('Auto-save off')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}')).toMatchObject({
      autoSave: false,
    });
    await user.type(editor(), ' more');
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(stored()?.notes[0]?.text).toBe('draft');

    await user.click(screen.getByRole('button', { name: 'Delete saved copy' }));
    expect(localStorage.getItem(NOTES_KEY)).toBeNull();
    expect(editor()).toHaveValue('draft more');
  });

  it('wipes every saved note after a second click on Clear saved notes', async () => {
    const user = userEvent.setup();
    render(<Notepad />);
    await user.type(editor(), 'secret-ish');
    await waitFor(() => {
      expect(localStorage.getItem(NOTES_KEY)).not.toBeNull();
    });
    await user.click(screen.getByRole('button', { name: 'Clear saved notes' }));
    expect(localStorage.getItem(NOTES_KEY)).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Click again to delete all notes' }));
    expect(localStorage.getItem(NOTES_KEY)).toBeNull();
    expect(editor()).toHaveValue('');
    expect(tabTitles()).toEqual(['Untitled 1']);
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(localStorage.getItem(NOTES_KEY)).toBeNull();
  });

  it('only captures Tab when asked to, with Esc as the way out', async () => {
    const user = userEvent.setup();
    render(<Notepad />);
    await user.click(editor());
    await user.tab();
    expect(editor()).not.toHaveFocus();

    await user.click(screen.getByRole('switch', { name: 'Tab key inserts spaces' }));
    await user.click(editor());
    await user.keyboard('{Tab}x');
    expect(editor()).toHaveValue('    x');
    await user.keyboard('{Escape}{Tab}');
    expect(editor()).not.toHaveFocus();
  });

  it('saves an unlinked note as a .txt download and changes view options', async () => {
    const user = userEvent.setup();
    render(<Notepad />);
    await user.type(editor(), 'line one');
    await user.keyboard('{Control>}s{/Control}');
    expect(downloadText).toHaveBeenCalledWith('line one', 'Untitled 1.txt');
    expect(screen.getByText('Downloaded Untitled 1.txt.')).toBeInTheDocument();

    expect(editor()).toHaveClass('font-mono');
    await user.click(screen.getByRole('radio', { name: 'Sans' }));
    expect(editor()).toHaveClass('font-sans');
    await user.click(screen.getByRole('switch', { name: 'Word wrap' }));
    expect(editor()).toHaveAttribute('wrap', 'off');
  });
});

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { runRegex, type RunRequest } from './logic/regex';
import RegexTester from './RegexTester';
import type * as Runner from './runner';
import { REGEX_TIMEOUT_MS, type WorkerOutcome } from './runner';

// jsdom has no Worker: run the same pure logic in-process, and simulate a timeout for one
// known catastrophic pattern (the real worker/timeout path is covered by runner.test.ts).
vi.mock('./runner', async (importOriginal) => {
  const actual = await importOriginal<typeof Runner>();
  return {
    ...actual,
    wait: () => Promise.resolve(),
    runRegexInWorker: (request: RunRequest): Promise<WorkerOutcome> =>
      Promise.resolve(
        request.pattern === '(a+)+$'
          ? { status: 'timeout', timeoutMs: actual.REGEX_TIMEOUT_MS }
          : { status: 'done', response: runRegex(request), durationMs: 0.4 },
      ),
  };
});

afterEach(() => {
  vi.restoreAllMocks();
});

function setup() {
  const user = userEvent.setup();
  render(<RegexTester />);
  const pattern = () => screen.getByRole('textbox', { name: /^pattern$/i });
  const testString = () => screen.getByRole('textbox', { name: /test string/i });
  async function enterPattern(value: string) {
    await user.clear(pattern());
    await user.click(pattern());
    await user.paste(value);
  }
  async function enterText(value: string) {
    await user.clear(testString());
    await user.click(testString());
    await user.paste(value);
  }
  const status = () =>
    screen.getByText(/match|Stopped|Enter a pattern/, { selector: 'p[role="status"]' });
  return { user, pattern, testString, enterPattern, enterText, status };
}

describe('RegexTester', () => {
  it('loads the sample and lists matches with numbered and named groups', async () => {
    const { user, status } = setup();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    expect(
      await screen.findByText(/^3 matches/, { selector: 'p[role="status"]' }),
    ).toBeInTheDocument();
    expect(status()).toHaveTextContent('3 matches · <1 ms');

    const preview = screen.getByLabelText('Highlighted matches');
    expect(
      within(preview)
        .getAllByText(/@/, { selector: 'mark' })
        .map((mark) => mark.textContent),
    ).toEqual(['ada@example.com', 'grace.hopper@navy.mil', 'linus@kernel.org']);
    const first = within(screen.getByRole('list', { name: 'Matches' })).getAllByRole('listitem')[0];
    if (!first) throw new Error('no matches listed');
    expect(first).toHaveTextContent('#1 · 5–20');
    expect(first).toHaveTextContent('$1 $<user>ada');
    expect(first).toHaveTextContent('$2 $<domain>example.com');
  });

  it('shows inline syntax errors without running anything', async () => {
    const { enterPattern } = setup();
    await enterPattern('(unclosed');
    expect(screen.getByRole('alert')).toHaveTextContent(/unterminated/i);
    expect(screen.getByRole('textbox', { name: /^pattern$/i })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('toggles flags and splits pasted /pattern/flags literals', async () => {
    const { user, enterPattern, enterText, pattern } = setup();
    await enterText('Cat cat CAT');
    await enterPattern('cat');
    expect(
      await screen.findByText(/^1 match/, { selector: 'p[role="status"]' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^i:/ }));
    expect(
      await screen.findByText(/^3 matches/, { selector: 'p[role="status"]' }),
    ).toBeInTheDocument();

    await enterPattern('/c.t/gi');
    expect(pattern()).toHaveValue('c.t');
    expect(screen.getByRole('button', { name: /^i:/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^g:/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('handles zero-length matches without hanging', async () => {
    const { enterPattern, enterText } = setup();
    await enterText('ab');
    await enterPattern('x*');
    expect(
      await screen.findByText(/^3 matches/, { selector: 'p[role="status"]' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/empty match/)).toHaveLength(3);
  });

  it('applies presets', async () => {
    const { user, pattern } = setup();
    await user.click(screen.getByRole('button', { name: 'IPv4' }));
    expect(pattern()).toHaveDisplayValue(/25\[0-5\]/);
    expect(
      await screen.findByText(/^3 matches/, { selector: 'p[role="status"]' }),
    ).toBeInTheDocument();
  });

  it('replaces using group references', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'ISO Date' }));
    await user.click(screen.getByRole('tab', { name: 'Replace' }));
    expect(screen.getByRole('textbox', { name: /replacement/i })).toHaveValue(
      '$<day>/$<month>/$<year>',
    );
    expect(
      await screen.findByText('Released 29/11/2026, patched 01/12/2026; not 2026-13-40.'),
    ).toBeInTheDocument();
  });

  it('reports a timeout for catastrophic backtracking instead of freezing', async () => {
    const { enterPattern, enterText } = setup();
    await enterText('aaaaaaaaaaaaaaaaaaaaaaaaaaaa!');
    await enterPattern('(a+)+$');
    expect(await screen.findByText('Pattern timed out')).toBeInTheDocument();
    expect(screen.getByText(`Stopped after ${REGEX_TIMEOUT_MS} ms`)).toBeInTheDocument();
  });

  it('never writes patterns or text to web storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    await screen.findByText(/^3 matches/, { selector: 'p[role="status"]' });
    expect(setItem).not.toHaveBeenCalled();
    expect(window.localStorage).toHaveLength(0);
  });
});

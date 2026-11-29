import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toBase64Url, utf8Encode } from '@/utils/encoding';

import JwtInspector from './JwtInspector';

const b64 = (value: unknown) => toBase64Url(utf8Encode(JSON.stringify(value)));
const nowS = () => Math.floor(Date.now() / 1000);

afterEach(() => {
  vi.restoreAllMocks();
});

function setup() {
  const user = userEvent.setup();
  render(<JwtInspector />);
  const tokenInput = () => screen.getByRole('textbox', { name: /encoded token/i });
  async function pasteToken(token: string) {
    await user.clear(tokenInput());
    await user.click(tokenInput());
    await user.paste(token);
  }
  return { user, tokenInput, pasteToken };
}

describe('JwtInspector', () => {
  it('shows inline validation errors for malformed tokens', async () => {
    const { pasteToken, tokenInput } = setup();
    await pasteToken('abc.def');
    expect(tokenInput()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/3 dot-separated segments.*has 2/)).toBeInTheDocument();

    await pasteToken(`${b64({ alg: 'HS256' })}.e30$.`);
    expect(screen.getByText(/payload segment is not valid Base64URL/i)).toBeInTheDocument();

    await pasteToken(`${b64({ alg: 'HS256' })}.${toBase64Url(utf8Encode('{oops'))}.`);
    expect(screen.getByText(/payload is not valid JSON/i)).toBeInTheDocument();
  });

  it('loads a locally signed sample, decodes it and verifies the signature', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /load sample/i }));

    expect(await screen.findByText('Verified')).toBeInTheDocument();
    expect(screen.getByLabelText(/decoded header json/i)).toHaveTextContent('"HS256"');
    expect(screen.getByLabelText(/decoded payload json/i)).toHaveTextContent('"Demo User"');
    expect(screen.getByText('Valid')).toBeInTheDocument();
    for (const claim of ['iss', 'sub', 'aud', 'exp', 'nbf', 'iat', 'jti']) {
      expect(screen.getByText(claim, { selector: 'code' })).toBeInTheDocument();
    }
  });

  it('reports an invalid signature for the wrong secret and validates secret formats', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    await screen.findByText('Verified');

    const secret = screen.getByLabelText(/^secret$/i);
    expect(secret).toHaveAttribute('type', 'password');
    await user.clear(secret);
    await user.type(secret, 'not-the-secret');
    await user.click(screen.getByRole('radio', { name: 'UTF-8 text' }));
    expect(await screen.findByText('Invalid signature')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Hex' }));
    expect(screen.getByText(/hex may only contain/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /show value/i }));
    expect(secret).toHaveAttribute('type', 'text');
  });

  it('verifies a pasted token with a UTF-8 secret', async () => {
    const { user, pasteToken } = setup();
    await pasteToken(
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
    );
    await user.type(screen.getByLabelText(/^secret$/i), 'your-256-bit-secret');
    expect(await screen.findByText('Verified')).toBeInTheDocument();
    expect(screen.getByText(/no exp claim/i)).toBeInTheDocument();
  });

  it('flags alg "none" tokens with a security callout', async () => {
    const { pasteToken } = setup();
    await pasteToken(`${b64({ alg: 'none' })}.${b64({ sub: 'admin' })}.`);
    expect(screen.getByRole('alert')).toHaveTextContent(/unsecured token/i);
    expect(screen.getByText(/nothing to verify/i)).toBeInTheDocument();
  });

  it('explains that asymmetric algorithms are not verified here', async () => {
    const { pasteToken } = setup();
    await pasteToken(`${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ sub: 'x' })}.c2ln`);
    expect(screen.getByText(/hmac verification only/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^secret$/i)).not.toBeInTheDocument();
  });

  it('shows Expired and Not yet valid statuses', async () => {
    const { pasteToken } = setup();
    await pasteToken(`${b64({ alg: 'HS256' })}.${b64({ exp: nowS() - 60 })}.`);
    expect(screen.getByText('Expired')).toBeInTheDocument();
    await pasteToken(`${b64({ alg: 'HS256' })}.${b64({ nbf: nowS() + 3600 })}.`);
    expect(screen.getByText('Not yet valid')).toBeInTheDocument();
    const claims = screen.getByRole('term');
    expect(within(claims).getByText('nbf')).toBeInTheDocument();
  });

  it('clears the token and secret, and never writes to web storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { user, tokenInput } = setup();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    await screen.findByText('Verified');
    await user.click(screen.getByRole('button', { name: /^clear$/i }));
    expect(tokenInput()).toHaveValue('');
    expect(screen.queryByLabelText(/^secret$/i)).not.toBeInTheDocument();
    expect(setItem).not.toHaveBeenCalled();
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });
});

import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import HashStudio from './HashStudio';

const SHA256_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const SHA1_ABC = 'a9993e364706816aba3e25717850c26c9cd0d89d';
const HMAC_SHA256_JEFE = '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843';

afterEach(() => {
  vi.restoreAllMocks();
});

function setup() {
  const user = userEvent.setup();
  render(<HashStudio />);
  return user;
}

const digestRow = (algorithm: string) =>
  within(screen.getByRole('list', { name: 'Digests' }))
    .getAllByRole('listitem')
    .find((item) => item.textContent.startsWith(algorithm)) ?? null;

describe('HashStudio — Hash tab', () => {
  it('hashes text live and marks SHA-1 as legacy', async () => {
    const user = setup();
    await user.type(screen.getByRole('textbox', { name: /text to hash/i }), 'abc');
    expect(await screen.findByText(SHA256_ABC)).toBeInTheDocument();
    expect(screen.getByText(SHA1_ABC)).toBeInTheDocument();
    expect(within(digestRow('SHA-1') ?? document.body).getByText('Legacy')).toBeInTheDocument();
    expect(screen.getByText('3 bytes (UTF-8)')).toBeInTheDocument();
  });

  it('switches output encodings', async () => {
    const user = setup();
    await user.type(screen.getByRole('textbox', { name: /text to hash/i }), 'abc');
    await screen.findByText(SHA256_ABC);
    await user.click(screen.getByRole('radio', { name: 'Hex (UPPER)' }));
    expect(screen.getByText(SHA256_ABC.toUpperCase())).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Base64' }));
    expect(screen.getByText('ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Base64URL' }));
    expect(screen.getByText('ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0')).toBeInTheDocument();
  });

  it('verifies an expected checksum case-insensitively, and reports no match', async () => {
    const user = setup();
    await user.type(screen.getByRole('textbox', { name: /text to hash/i }), 'abc');
    await screen.findByText(SHA256_ABC);
    const verify = screen.getByRole('textbox', { name: /verify checksum/i });

    await user.click(verify);
    await user.paste(`  ${SHA256_ABC.toUpperCase()}  abc.txt`);
    expect(screen.getByText('Matches SHA-256')).toBeInTheDocument();
    expect(within(digestRow('SHA-256') ?? document.body).getByText('Match')).toBeInTheDocument();

    await user.clear(verify);
    await user.paste(SHA256_ABC.replace(/^b/, 'c'));
    expect(screen.getByText('No match')).toBeInTheDocument();

    await user.clear(verify);
    await user.type(verify, 'not-a-hash!');
    expect(screen.getByText(/not a hex or base64 digest/i)).toBeInTheDocument();
  });

  it('hashes a chosen file locally, and clears it', async () => {
    const user = setup();
    await user.click(screen.getByRole('radio', { name: 'File' }));
    expect(screen.getByText(/choose a file/i)).toBeInTheDocument();

    await user.upload(
      screen.getByLabelText(/drop a file here/i),
      new File(['abc'], 'abc.txt', { type: 'text/plain' }),
    );
    expect(screen.getByText('abc.txt')).toBeInTheDocument();
    expect(screen.getByText(/3 B · 3 bytes · text\/plain/)).toBeInTheDocument();
    expect(await screen.findByText(SHA256_ABC)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear file/i }));
    expect(screen.getByLabelText(/drop a file here/i)).toBeInTheDocument();
  });

  it('accepts a dropped file', async () => {
    setup();
    fireEvent.click(screen.getByRole('radio', { name: 'File' }));
    const zone = screen.getByText(/drop a file here/i).closest('label');
    if (!zone) throw new Error('drop zone not found');
    fireEvent.drop(zone, { dataTransfer: { files: [new File(['abc'], 'dropped.bin')] } });
    expect(screen.getByText('dropped.bin')).toBeInTheDocument();
    expect(await screen.findByText(SHA256_ABC)).toBeInTheDocument();
  });
});

describe('HashStudio — HMAC tab', () => {
  it('computes and verifies HMACs (RFC 4231 test case 2)', async () => {
    const user = setup();
    await user.click(screen.getByRole('tab', { name: 'HMAC' }));
    expect(screen.getByText(/enter a secret key/i)).toBeInTheDocument();

    const key = screen.getByLabelText(/secret key/i);
    expect(key).toHaveAttribute('type', 'password');
    await user.type(key, 'Jefe');
    await user.type(
      screen.getByRole('textbox', { name: /message/i }),
      'what do ya want for nothing?',
    );
    expect(await screen.findByText(HMAC_SHA256_JEFE)).toBeInTheDocument();

    await user.click(screen.getByRole('textbox', { name: /verify hmac/i }));
    await user.paste(HMAC_SHA256_JEFE.toUpperCase());
    expect(screen.getByText('Matches HMAC-SHA256')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'HMAC-SHA512' }));
    expect(
      await screen.findByText(
        '164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('No match')).toBeInTheDocument();
  });

  it('validates the key format', async () => {
    const user = setup();
    await user.click(screen.getByRole('tab', { name: 'HMAC' }));
    await user.click(screen.getByRole('radio', { name: 'Hex' }));
    await user.type(screen.getByLabelText(/secret key/i), 'xyz');
    expect(screen.getByText(/hex may only contain/i)).toBeInTheDocument();
  });

  it('never writes inputs, keys or hashes to web storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const user = setup();
    await user.type(screen.getByRole('textbox', { name: /text to hash/i }), 'secret text');
    await user.click(screen.getByRole('tab', { name: 'HMAC' }));
    await user.type(screen.getByLabelText(/secret key/i), 'k');
    await user.type(screen.getByRole('textbox', { name: /message/i }), 'm');
    await screen.findByLabelText('HMAC output');
    expect(setItem).not.toHaveBeenCalled();
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });
});

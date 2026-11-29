import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import QrGenerator from './QrGenerator';

let downloads: { name: string; blob: Blob | undefined }[] = [];
const blobs: Blob[] = [];
const fillRect = vi.fn();

beforeEach(() => {
  downloads = [];
  blobs.length = 0;
  fillRect.mockClear();
  URL.createObjectURL = vi.fn((blob: Blob) => {
    blobs.push(blob);
    return `blob:${blobs.length}`;
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push({ name: this.download, blob: blobs[Number(this.href.split(':')[1]) - 1] });
  });
  // jsdom has no canvas implementation.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        fillRect,
        fillStyle: '',
        imageSmoothingEnabled: true,
      }) as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
    callback(new Blob(['png'], { type: 'image/png' }));
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup() {
  const user = userEvent.setup();
  render(<QrGenerator />);
  const payload = () => screen.getByLabelText('Encoded payload').textContent;
  return { user, payload };
}

describe('QrGenerator', () => {
  it('renders an SVG QR code for the default URL without inline styles', () => {
    const { payload } = setup();
    const svg = screen.getByRole('img', { name: /qr code, version \d+/i });
    expect(svg.querySelector('path')?.getAttribute('d')).toMatch(/^M4 4h7v1h-7z/);
    expect(svg.querySelector('[style]')).toBeNull();
    expect(payload()).toBe('https://thethtwe-dev.github.io');
    expect(
      screen.getByText(/version \d+ · \d+×\d+ modules · ECC M · 30 bytes/i),
    ).toBeInTheDocument();
  });

  it('builds an escaped Wi-Fi payload and masks the password until revealed', async () => {
    const { user, payload } = setup();
    await user.click(screen.getByRole('radio', { name: 'Wi-Fi' }));
    expect(screen.getByText(/enter the network name/i)).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: /network name/i }), 'Café;Guest');
    await user.type(screen.getByLabelText(/^password$/i), 'p@ss:word');
    expect(payload()).toBe(String.raw`WIFI:T:WPA;S:Café\;Guest;P:•••••••••;;`);

    await user.click(screen.getByRole('button', { name: /show value/i }));
    expect(payload()).toBe(String.raw`WIFI:T:WPA;S:Café\;Guest;P:p@ss\:word;;`);

    await user.click(screen.getByRole('radio', { name: 'None' }));
    await user.click(screen.getByRole('switch', { name: /hidden network/i }));
    expect(payload()).toBe(String.raw`WIFI:T:nopass;S:Café\;Guest;H:true;;`);
  });

  it('builds email and SMS payloads and validates them', async () => {
    const { user, payload } = setup();
    await user.click(screen.getByRole('radio', { name: 'Email' }));
    await user.type(screen.getByRole('textbox', { name: /^to$/i }), 'not-an-email');
    expect(screen.getByText(/doesn’t look like an email address/i)).toBeInTheDocument();
    await user.clear(screen.getByRole('textbox', { name: /^to$/i }));
    await user.type(screen.getByRole('textbox', { name: /^to$/i }), 'ada@example.com');
    await user.type(screen.getByRole('textbox', { name: /subject/i }), 'Hi there');
    expect(payload()).toBe('mailto:ada@example.com?subject=Hi%20there');

    await user.click(screen.getByRole('radio', { name: 'Phone / SMS' }));
    await user.click(screen.getByRole('radio', { name: 'SMS (sms:)' }));
    await user.type(screen.getByRole('textbox', { name: /phone number/i }), '+1 (555) 010-9999');
    await user.type(screen.getByRole('textbox', { name: /message/i }), 'On my way');
    expect(payload()).toBe('sms:+15550109999?body=On%20my%20way');
  });

  it('applies error-correction level and quiet-zone changes', async () => {
    const { user } = setup();
    const before = screen.getByRole('img', { name: /qr code/i }).getAttribute('viewBox');
    await user.click(screen.getByRole('radio', { name: 'H (30%)' }));
    expect(screen.getByText(/ECC H/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /qr code/i }).getAttribute('viewBox')).not.toBe(before);
  });

  it('warns about inverted and low-contrast colours and validates hex input', async () => {
    const { user } = setup();
    expect(screen.getByText('Contrast 21.0:1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Inverted' }));
    expect(screen.getByText('Inverted colours')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Classic' }));
    const foreground = screen.getByRole('textbox', { name: /foreground \(hex\)/i });
    await user.clear(foreground);
    await user.type(foreground, '#dddddd');
    expect(screen.getByText(/low contrast/i)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /qr code/i }).querySelector('path')).toHaveAttribute(
      'fill',
      '#dddddd',
    );

    await user.clear(foreground);
    await user.type(foreground, '#12');
    expect(screen.getByText('Use #rgb or #rrggbb.')).toBeInTheDocument();
  });

  it('downloads SVG and PNG files at the chosen size', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /^svg$/i }));
    expect(downloads[0]?.name).toBe('qr-code.svg');
    expect(downloads[0]?.blob?.type).toBe('image/svg+xml');
    const svgText = await downloads[0]?.blob?.text();
    expect(svgText).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svgText).not.toMatch(/style=/);

    await user.click(screen.getByRole('radio', { name: '1024px' }));
    await user.click(screen.getByRole('button', { name: /png \(1024px\)/i }));
    await waitFor(() => {
      expect(downloads[1]?.name).toBe('qr-code-1024.png');
    });
    expect(fillRect).toHaveBeenCalled();
  });

  it('hides Copy PNG when image clipboard is unsupported', () => {
    setup();
    expect(screen.queryByRole('button', { name: /copy png/i })).not.toBeInTheDocument();
  });

  it('copies the PNG when ClipboardItem is available', async () => {
    // userEvent.setup() installs its own clipboard stub, so replace it afterwards.
    const user = userEvent.setup();
    const write = vi.fn((_items: unknown[]) => Promise.resolve());
    const FakeClipboardItem = Object.assign(
      function FakeClipboardItem() {
        // Instances only need to exist for clipboard.write().
      },
      { supports: () => true },
    );
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { write, writeText: vi.fn() },
    });
    render(<QrGenerator />);
    await user.click(screen.getByRole('button', { name: /copy png/i }));
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('never writes payloads or Wi-Fi passwords to web storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { user } = setup();
    await user.click(screen.getByRole('radio', { name: 'Wi-Fi' }));
    await user.type(screen.getByRole('textbox', { name: /network name/i }), 'Home');
    await user.type(screen.getByLabelText(/^password$/i), 'supersecret');
    expect(setItem).not.toHaveBeenCalled();
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });
});

import { describe, expect, it } from 'vitest';

import {
  buildEmailPayload,
  buildPhonePayload,
  buildWifiPayload,
  checkEmail,
  checkPhone,
  checkText,
  checkWifi,
  escapeWifiValue,
  normalizePhoneNumber,
} from './payload';

const wifi = { ssid: 'Home', password: 'correct horse', encryption: 'WPA', hidden: false } as const;

describe('Wi-Fi payload', () => {
  it('builds the standard WIFI: string', () => {
    expect(buildWifiPayload(wifi)).toBe('WIFI:T:WPA;S:Home;P:correct horse;;');
  });

  it('escapes backslash, semicolon, comma, colon and quote', () => {
    expect(escapeWifiValue(String.raw`a\b;c,d:e"f`)).toBe(String.raw`a\\b\;c\,d\:e\"f`);
    const password = String.raw`p:a,s"s\x`;
    expect(buildWifiPayload({ ...wifi, ssid: 'Café;Guest', password })).toBe(
      String.raw`WIFI:T:WPA;S:Café\;Guest;P:p\:a\,s\"s\\x;;`,
    );
  });

  it('omits the password for open networks and flags hidden networks', () => {
    expect(buildWifiPayload({ ...wifi, encryption: 'nopass', hidden: true })).toBe(
      'WIFI:T:nopass;S:Home;H:true;;',
    );
    expect(buildWifiPayload({ ...wifi, encryption: 'WEP', password: 'abcde' })).toBe(
      'WIFI:T:WEP;S:Home;P:abcde;;',
    );
  });

  it('requires an SSID and warns about unusual key lengths', () => {
    expect(checkWifi({ ...wifi, ssid: '' })).toEqual({ payload: null, error: null, warning: null });
    expect(checkWifi({ ...wifi, password: 'short' }).warning).toMatch(/8–63/);
    expect(checkWifi({ ...wifi, encryption: 'WEP', password: 'abc' }).warning).toMatch(/WEP/);
    expect(checkWifi({ ...wifi, ssid: 'x'.repeat(33) }).warning).toMatch(/32 bytes/);
    expect(checkWifi(wifi)).toEqual({
      payload: 'WIFI:T:WPA;S:Home;P:correct horse;;',
      error: null,
      warning: null,
    });
  });
});

describe('email payload', () => {
  it('builds a mailto: URI with percent-encoded subject and body', () => {
    expect(
      buildEmailPayload({ to: 'ada@example.com', subject: 'Hi & bye?', body: 'Line 1\nLine 2' }),
    ).toBe('mailto:ada@example.com?subject=Hi%20%26%20bye%3F&body=Line%201%0ALine%202');
    expect(buildEmailPayload({ to: 'a@x.io, b@y.io', subject: '', body: '' })).toBe(
      'mailto:a@x.io,b@y.io',
    );
  });

  it('validates addresses', () => {
    expect(checkEmail({ to: ' , ', subject: '', body: '' })).toEqual({
      payload: null,
      error: null,
      warning: null,
    });
    expect(checkEmail({ to: 'nope', subject: '', body: '' }).error).toMatch(/doesn’t look like/);
    expect(checkEmail({ to: 'a@b.co', subject: 's', body: '' }).payload).toBe(
      'mailto:a@b.co?subject=s',
    );
  });
});

describe('phone payload', () => {
  it('normalizes numbers and builds tel: / sms: URIs', () => {
    expect(normalizePhoneNumber(' +1 (555) 010-9999 ')).toBe('+15550109999');
    expect(buildPhonePayload({ kind: 'tel', number: '+1 555 0100', message: 'ignored' })).toBe(
      'tel:+15550100',
    );
    expect(buildPhonePayload({ kind: 'sms', number: '555-0100', message: 'On my way!' })).toBe(
      'sms:5550100?body=On%20my%20way!',
    );
    expect(buildPhonePayload({ kind: 'sms', number: '5550100', message: '' })).toBe('sms:5550100');
  });

  it('validates numbers', () => {
    expect(checkPhone({ kind: 'tel', number: ' ', message: '' })).toEqual({
      payload: null,
      error: null,
      warning: null,
    });
    expect(checkPhone({ kind: 'tel', number: '555-CALL', message: '' }).error).toMatch(/digits/);
  });
});

describe('text payload', () => {
  it('passes text through and suggests a scheme for bare domains', () => {
    expect(checkText('')).toEqual({ payload: null, error: null, warning: null });
    expect(checkText('https://example.com').warning).toBeNull();
    expect(checkText('example.com/path').warning).toMatch(/https:\/\//);
    expect(checkText('www.example.org').warning).toMatch(/https:\/\//);
    expect(checkText('hello world').payload).toBe('hello world');
  });
});

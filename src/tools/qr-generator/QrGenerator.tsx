import { useMemo, useState } from 'react';

import { Card } from '@/components/ui/Card';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { utf8Encode } from '@/utils/encoding';

import { ContentForm } from './components/ContentForm';
import { COLOR_PRESETS, MODE_OPTIONS, type PngSize } from './components/options';
import { QrPreview } from './components/QrPreview';
import { StyleOptions } from './components/StyleOptions';
import { normalizeHexColor, parseHexColor } from '@/utils/color';

import { assessColors } from './logic/contrast';
import {
  buildWifiPayload,
  checkEmail,
  checkPhone,
  checkText,
  checkWifi,
  type EmailInput,
  type PayloadCheck,
  type PayloadMode,
  type PhoneInput,
  type WifiInput,
} from './logic/payload';
import { createQrCode, type EccLevel } from './logic/qr';

const DEFAULT_COLORS = COLOR_PRESETS[0];

interface ColorPair {
  foreground: string;
  background: string;
}

const EMPTY_MESSAGES: Readonly<Record<PayloadMode, string>> = {
  text: 'Enter a URL or some text to generate a QR code.',
  wifi: 'Enter the network name to generate a Wi-Fi QR code.',
  email: 'Enter an email address to generate a QR code.',
  phone: 'Enter a phone number to generate a QR code.',
};

/**
 * QR Code Generator — URL/text, Wi-Fi, email and phone/SMS payloads encoded locally (uqr),
 * rendered as a crisp SVG and exported as SVG or PNG. Inputs (including Wi-Fi passwords) live
 * in React state only.
 */
export default function QrGenerator() {
  const [mode, setMode] = useState<PayloadMode>('text');
  const [text, setText] = useState('https://thethtwe-dev.github.io');
  const [wifi, setWifi] = useState<WifiInput>({
    ssid: '',
    password: '',
    encryption: 'WPA',
    hidden: false,
  });
  const [revealPassword, setRevealPassword] = useState(false);
  const [email, setEmail] = useState<EmailInput>({ to: '', subject: '', body: '' });
  const [phone, setPhone] = useState<PhoneInput>({ kind: 'tel', number: '', message: '' });

  const [ecc, setEcc] = useState<EccLevel>('M');
  const [margin, setMargin] = useState(4);
  const [colors, setColors] = useState<ColorPair>({
    foreground: DEFAULT_COLORS.foreground,
    background: DEFAULT_COLORS.background,
  });
  const [colorInputs, setColorInputs] = useState<ColorPair>({
    foreground: DEFAULT_COLORS.foreground,
    background: DEFAULT_COLORS.background,
  });
  const [pngSize, setPngSize] = useState<PngSize>(512);

  const check: PayloadCheck = {
    text: () => checkText(text),
    wifi: () => checkWifi(wifi),
    email: () => checkEmail(email),
    phone: () => checkPhone(phone),
  }[mode]();
  const { payload } = check;

  const result = useMemo(
    () => (payload === null ? null : createQrCode(payload, ecc)),
    [payload, ecc],
  );

  const displayPayload =
    payload === null
      ? null
      : mode === 'wifi' && !revealPassword && wifi.encryption !== 'nopass'
        ? buildWifiPayload({ ...wifi, password: '•'.repeat(wifi.password.length) })
        : payload;

  const foregroundRgb = parseHexColor(colors.foreground);
  const backgroundRgb = parseHexColor(colors.background);
  const contrast =
    foregroundRgb && backgroundRgb
      ? assessColors(foregroundRgb, backgroundRgb)
      : { ratio: 1, risk: 'low-contrast' as const };

  function setColor(key: 'foreground' | 'background', input: string) {
    setColorInputs((previous) => ({ ...previous, [key]: input }));
    const normalized = normalizeHexColor(input);
    if (normalized) setColors((previous) => ({ ...previous, [key]: normalized }));
  }

  function applyColors(foreground: string, background: string) {
    setColors({ foreground, background });
    setColorInputs({ foreground, background });
  }

  const colorError = (input: string) => (normalizeHexColor(input) ? null : 'Use #rgb or #rrggbb.');

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <Card className="flex flex-col gap-5 p-5 lg:col-start-1 lg:row-start-1">
        <OptionGroup legend="Content" options={MODE_OPTIONS} value={mode} onValueChange={setMode} />
        <ContentForm
          mode={mode}
          text={text}
          onTextChange={setText}
          wifi={wifi}
          onWifiChange={setWifi}
          revealPassword={revealPassword}
          onRevealPasswordChange={setRevealPassword}
          email={email}
          onEmailChange={setEmail}
          phone={phone}
          onPhoneChange={setPhone}
          error={check.error}
          warning={check.warning}
        />
      </Card>

      <div className="lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <QrPreview
          result={result}
          displayPayload={displayPayload}
          payloadBytes={payload === null ? 0 : utf8Encode(payload).length}
          ecc={ecc}
          margin={margin}
          foreground={colors.foreground}
          background={colors.background}
          pngSize={pngSize}
          emptyMessage={EMPTY_MESSAGES[mode]}
        />
      </div>

      <Card className="p-5 lg:col-start-1 lg:row-start-2">
        <StyleOptions
          ecc={ecc}
          onEccChange={setEcc}
          margin={margin}
          onMarginChange={setMargin}
          foreground={colors.foreground}
          background={colors.background}
          foregroundInput={colorInputs.foreground}
          backgroundInput={colorInputs.background}
          onForegroundInput={(input) => {
            setColor('foreground', input);
          }}
          onBackgroundInput={(input) => {
            setColor('background', input);
          }}
          onPreset={applyColors}
          foregroundError={colorError(colorInputs.foreground)}
          backgroundError={colorError(colorInputs.background)}
          contrast={contrast}
          pngSize={pngSize}
          onPngSizeChange={setPngSize}
        />
      </Card>
    </div>
  );
}

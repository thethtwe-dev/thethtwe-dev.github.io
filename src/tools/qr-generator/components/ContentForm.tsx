import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { SecretField } from '@/components/ui/SecretField';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';

import type {
  EmailInput,
  PayloadMode,
  PhoneInput,
  WifiEncryption,
  WifiInput,
} from '../logic/payload';

const ENCRYPTION_OPTIONS: readonly Option<WifiEncryption>[] = [
  { value: 'WPA', label: 'WPA/WPA2' },
  { value: 'WEP', label: 'WEP' },
  { value: 'nopass', label: 'None' },
];

const PHONE_KIND_OPTIONS: readonly Option<PhoneInput['kind']>[] = [
  { value: 'tel', label: 'Call (tel:)' },
  { value: 'sms', label: 'SMS (sms:)' },
];

interface ContentFormProps {
  mode: PayloadMode;
  text: string;
  onTextChange: (text: string) => void;
  wifi: WifiInput;
  onWifiChange: (wifi: WifiInput) => void;
  revealPassword: boolean;
  onRevealPasswordChange: (revealed: boolean) => void;
  email: EmailInput;
  onEmailChange: (email: EmailInput) => void;
  phone: PhoneInput;
  onPhoneChange: (phone: PhoneInput) => void;
  error: string | null;
  warning: string | null;
}

export function ContentForm(props: ContentFormProps) {
  const { mode, error, warning } = props;
  const hint = warning ?? undefined;

  if (mode === 'text') {
    return (
      <TextArea
        label="URL or text"
        rows={3}
        mono={false}
        placeholder="https://example.com"
        value={props.text}
        hint={hint ?? `${new TextEncoder().encode(props.text).length} bytes`}
        onChange={(event) => {
          props.onTextChange(event.currentTarget.value);
        }}
      />
    );
  }

  if (mode === 'wifi') {
    const { wifi, onWifiChange } = props;
    return (
      <div className="flex flex-col gap-4">
        <TextField
          label="Network name (SSID)"
          value={wifi.ssid}
          mono={false}
          error={error}
          onChange={(event) => {
            onWifiChange({ ...wifi, ssid: event.currentTarget.value });
          }}
        />
        <OptionGroup
          legend="Encryption"
          options={ENCRYPTION_OPTIONS}
          value={wifi.encryption}
          onValueChange={(encryption) => {
            onWifiChange({ ...wifi, encryption });
          }}
        />
        {wifi.encryption !== 'nopass' && (
          <SecretField
            label="Password"
            value={wifi.password}
            hint={hint ?? 'Encoded into the QR code — anyone who scans it can join.'}
            revealed={props.revealPassword}
            onRevealedChange={props.onRevealPasswordChange}
            onChange={(event) => {
              onWifiChange({ ...wifi, password: event.currentTarget.value });
            }}
          />
        )}
        <Toggle
          label="Hidden network"
          description="The network doesn’t broadcast its name."
          checked={wifi.hidden}
          onCheckedChange={(hidden) => {
            onWifiChange({ ...wifi, hidden });
          }}
        />
      </div>
    );
  }

  if (mode === 'email') {
    const { email, onEmailChange } = props;
    return (
      <div className="flex flex-col gap-4">
        <TextField
          label="To"
          inputMode="email"
          placeholder="name@example.com"
          value={email.to}
          error={error}
          hint="Separate several addresses with commas."
          onChange={(event) => {
            onEmailChange({ ...email, to: event.currentTarget.value });
          }}
        />
        <TextField
          label="Subject"
          mono={false}
          value={email.subject}
          onChange={(event) => {
            onEmailChange({ ...email, subject: event.currentTarget.value });
          }}
        />
        <TextArea
          label="Body"
          rows={3}
          mono={false}
          value={email.body}
          onChange={(event) => {
            onEmailChange({ ...email, body: event.currentTarget.value });
          }}
        />
      </div>
    );
  }

  const { phone, onPhoneChange } = props;
  return (
    <div className="flex flex-col gap-4">
      <OptionGroup
        legend="Action"
        options={PHONE_KIND_OPTIONS}
        value={phone.kind}
        onValueChange={(kind) => {
          onPhoneChange({ ...phone, kind });
        }}
      />
      <TextField
        label="Phone number"
        inputMode="tel"
        placeholder="+1 555 010 9999"
        value={phone.number}
        error={error}
        onChange={(event) => {
          onPhoneChange({ ...phone, number: event.currentTarget.value });
        }}
      />
      {phone.kind === 'sms' && (
        <TextArea
          label="Message (optional)"
          rows={3}
          mono={false}
          value={phone.message}
          onChange={(event) => {
            onPhoneChange({ ...phone, message: event.currentTarget.value });
          }}
        />
      )}
    </div>
  );
}

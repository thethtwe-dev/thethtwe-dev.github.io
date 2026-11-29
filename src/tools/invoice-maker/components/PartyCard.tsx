import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';

import type { Party } from '../logic/invoice';

interface PartyCardProps {
  title: string;
  party: Party;
  namePlaceholder: string;
  onChange: (party: Party) => void;
}

export function PartyCard({ title, party, namePlaceholder, onChange }: PartyCardProps) {
  const update = (patch: Partial<Party>) => {
    onChange({ ...party, ...patch });
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <TextField
          label="Name or business"
          mono={false}
          maxLength={200}
          placeholder={namePlaceholder}
          value={party.name}
          onChange={(event) => {
            update({ name: event.currentTarget.value });
          }}
        />
        <TextArea
          label="Address"
          mono={false}
          rows={2}
          maxLength={1000}
          value={party.address}
          onChange={(event) => {
            update({ address: event.currentTarget.value });
          }}
        />
        <TextField
          label="Email / phone"
          mono={false}
          maxLength={200}
          value={party.contact}
          onChange={(event) => {
            update({ contact: event.currentTarget.value });
          }}
        />
      </CardContent>
    </Card>
  );
}

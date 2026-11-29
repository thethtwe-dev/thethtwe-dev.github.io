import { ImagePlus, X } from 'lucide-react';
import { useId } from 'react';

import { Button } from '@/components/ui/Button';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { cn } from '@/utils/cn';

import { DOCUMENT_TYPES, type DocumentType, type InvoiceData } from '../logic/invoice';
import { type CurrencyCode, isCurrencyCode } from '../logic/money';
import { CURRENCY_OPTIONS, DOCUMENT_TYPE_OPTIONS } from './options';

interface DocumentCardProps {
  invoice: InvoiceData;
  onChange: (patch: Partial<InvoiceData>) => void;
  logoUrl: string | null;
  logoError: string | null;
  onLogoFile: (file: File) => void;
  onLogoRemove: () => void;
}

export function DocumentCard({
  invoice,
  onChange,
  logoUrl,
  logoError,
  onLogoFile,
  onLogoRemove,
}: DocumentCardProps) {
  const logoInputId = useId();
  const secondDate = DOCUMENT_TYPES[invoice.type].secondDate;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Document</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <OptionGroup<DocumentType>
          legend="Type"
          options={DOCUMENT_TYPE_OPTIONS}
          value={invoice.type}
          onValueChange={(type) => {
            onChange({ type });
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Number"
            value={invoice.number}
            maxLength={200}
            onChange={(event) => {
              onChange({ number: event.currentTarget.value });
            }}
          />
          <SelectField
            label="Currency"
            value={invoice.currency}
            options={CURRENCY_OPTIONS}
            onChange={(event) => {
              const currency: string = event.currentTarget.value;
              if (isCurrencyCode(currency)) onChange({ currency: currency satisfies CurrencyCode });
            }}
          />
          <TextField
            label="Issue date"
            type="date"
            value={invoice.issueDate}
            onChange={(event) => {
              onChange({ issueDate: event.currentTarget.value });
            }}
          />
          {secondDate !== null && (
            <TextField
              label={secondDate}
              type="date"
              value={invoice.dueDate}
              onChange={(event) => {
                onChange({ dueDate: event.currentTarget.value });
              }}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {logoUrl !== null && (
            <img
              src={logoUrl}
              alt="Logo"
              className="h-12 max-w-32 rounded-md border border-border bg-paper object-contain p-1"
            />
          )}
          <label
            htmlFor={logoInputId}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent',
            )}
          >
            <ImagePlus aria-hidden="true" />
            {logoUrl === null ? 'Add logo' : 'Change logo'}
            <input
              id={logoInputId}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) onLogoFile(file);
                event.currentTarget.value = '';
              }}
            />
          </label>
          {logoUrl !== null && (
            <Button size="sm" variant="ghost" onClick={onLogoRemove}>
              <X aria-hidden="true" />
              Remove logo
            </Button>
          )}
          <p className={cn('w-full text-xs', logoError ? 'text-danger' : 'text-fg-muted')}>
            {logoError ?? 'PNG, JPEG or WebP up to 2 MiB. It stays on this device.'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';

import type { DiscountKind, InvoiceData, Totals } from '../logic/invoice';
import { formatMoney } from '../logic/money';
import { DISCOUNT_KIND_OPTIONS } from './options';

interface AdjustmentsCardProps {
  invoice: InvoiceData;
  totals: Totals;
  onChange: (patch: Partial<InvoiceData>) => void;
}

export function AdjustmentsCard({ invoice, totals, onChange }: AdjustmentsCardProps) {
  const money = (minor: bigint) => formatMoney(minor, invoice.currency);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Totals &amp; notes</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3">
          <OptionGroup<DiscountKind>
            legend="Discount"
            options={DISCOUNT_KIND_OPTIONS}
            value={invoice.discount.kind}
            onValueChange={(kind) => {
              onChange({ discount: { ...invoice.discount, kind } });
            }}
          />
          <TextField
            label={invoice.discount.kind === 'percent' ? 'Discount (%)' : 'Discount amount'}
            inputMode="decimal"
            placeholder="0"
            value={invoice.discount.value}
            error={totals.errors.discount}
            onChange={(event) => {
              onChange({ discount: { ...invoice.discount, value: event.currentTarget.value } });
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Tax label"
            mono={false}
            maxLength={200}
            placeholder="Tax / VAT / Commercial Tax"
            value={invoice.tax.label}
            onChange={(event) => {
              onChange({ tax: { ...invoice.tax, label: event.currentTarget.value } });
            }}
          />
          <TextField
            label="Tax rate (%)"
            inputMode="decimal"
            placeholder="0"
            value={invoice.tax.rate}
            error={totals.errors.tax}
            onChange={(event) => {
              onChange({ tax: { ...invoice.tax, rate: event.currentTarget.value } });
            }}
          />
          <TextField
            label="Shipping / fee label"
            mono={false}
            maxLength={200}
            placeholder="Delivery"
            value={invoice.shipping.label}
            onChange={(event) => {
              onChange({ shipping: { ...invoice.shipping, label: event.currentTarget.value } });
            }}
          />
          <TextField
            label="Shipping / fee amount"
            inputMode="decimal"
            placeholder="0"
            value={invoice.shipping.amount}
            error={totals.errors.shipping}
            onChange={(event) => {
              onChange({ shipping: { ...invoice.shipping, amount: event.currentTarget.value } });
            }}
          />
        </div>

        <dl
          aria-label="Totals"
          className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 rounded-lg bg-surface-muted px-3 py-2.5 font-mono text-sm tabular-nums"
        >
          <dt className="text-fg-muted">Subtotal</dt>
          <dd className="text-right">{money(totals.subtotal)}</dd>
          <dt className="text-fg-muted">Discount</dt>
          <dd className="text-right">{money(-totals.discount)}</dd>
          <dt className="text-fg-muted">Tax</dt>
          <dd className="text-right">{money(totals.tax)}</dd>
          <dt className="text-fg-muted">Shipping / fee</dt>
          <dd className="text-right">{money(totals.shipping)}</dd>
          <dt className="font-semibold text-fg">Grand total</dt>
          <dd className="text-right font-semibold text-fg">{money(totals.total)}</dd>
        </dl>

        <TextArea
          label="Notes & payment instructions"
          mono={false}
          rows={4}
          maxLength={5000}
          placeholder="Bank account, KBZPay / WavePay number, payment terms…"
          value={invoice.notes}
          onChange={(event) => {
            onChange({ notes: event.currentTarget.value });
          }}
        />
      </CardContent>
    </Card>
  );
}

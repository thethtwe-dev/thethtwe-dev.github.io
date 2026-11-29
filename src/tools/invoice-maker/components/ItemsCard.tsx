import { ArrowDown, ArrowUp, Copy, Plus, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';

import type { LineItem, Totals } from '../logic/invoice';
import { type CurrencyCode, formatMoney } from '../logic/money';

interface ItemsCardProps {
  items: readonly LineItem[];
  totals: Totals;
  currency: CurrencyCode;
  onChange: (id: string, patch: Partial<LineItem>) => void;
  onAdd: () => void;
  onDuplicate: (id: string) => void;
  onMove: (id: string, offset: -1 | 1) => void;
  onRemove: (id: string) => void;
  canAdd: boolean;
}

export function ItemsCard({
  items,
  totals,
  currency,
  onChange,
  onAdd,
  onDuplicate,
  onMove,
  onRemove,
  canAdd,
}: ItemsCardProps) {
  const [announcement, setAnnouncement] = useState('');
  const lines = new Map(totals.lines.map((line) => [line.id, line]));
  const name = (item: LineItem, index: number) =>
    item.description.trim() === '' ? `item ${String(index + 1)}` : item.description.trim();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Line items</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ol aria-label="Line items" className="flex flex-col gap-3">
          {items.map((item, index) => {
            const line = lines.get(item.id);
            const label = name(item, index);
            return (
              <li key={item.id} className="flex flex-col gap-3 rounded-lg border border-border p-3">
                <div className="flex items-start gap-2">
                  <span className="mt-8 w-5 shrink-0 text-right font-mono text-xs text-fg-subtle tabular-nums">
                    {index + 1}
                  </span>
                  <TextField
                    label="Description"
                    mono={false}
                    maxLength={1000}
                    className="min-w-0 flex-1"
                    value={item.description}
                    onChange={(event) => {
                      onChange(item.id, { description: event.currentTarget.value });
                    }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 pl-7 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.4fr)]">
                  <TextField
                    label="Quantity"
                    inputMode="decimal"
                    value={item.quantity}
                    error={line?.quantityError}
                    onChange={(event) => {
                      onChange(item.id, { quantity: event.currentTarget.value });
                    }}
                  />
                  <TextField
                    label="Unit price"
                    inputMode="decimal"
                    value={item.unitPrice}
                    error={line?.priceError}
                    onChange={(event) => {
                      onChange(item.id, { unitPrice: event.currentTarget.value });
                    }}
                  />
                  <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
                    <span className="text-sm font-medium text-fg">Amount</span>
                    <output className="flex h-9 items-center justify-end font-mono text-sm text-fg tabular-nums">
                      {line?.amount === null || line?.amount === undefined
                        ? '—'
                        : formatMoney(line.amount, currency)}
                    </output>
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-1 pl-7">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Move ${label} up`}
                    aria-disabled={index === 0}
                    onClick={() => {
                      if (index === 0) return;
                      onMove(item.id, -1);
                      setAnnouncement(`${label} moved to position ${String(index)}.`);
                    }}
                  >
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Move ${label} down`}
                    aria-disabled={index === items.length - 1}
                    onClick={() => {
                      if (index === items.length - 1) return;
                      onMove(item.id, 1);
                      setAnnouncement(`${label} moved to position ${String(index + 2)}.`);
                    }}
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Duplicate ${label}`}
                    aria-disabled={!canAdd}
                    onClick={() => {
                      if (!canAdd) return;
                      onDuplicate(item.id);
                      setAnnouncement(`${label} duplicated.`);
                    }}
                  >
                    <Copy aria-hidden="true" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Remove ${label}`}
                    onClick={() => {
                      onRemove(item.id);
                      setAnnouncement(`${label} removed.`);
                    }}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          disabled={!canAdd}
          onClick={onAdd}
        >
          <Plus aria-hidden="true" />
          Add item
        </Button>
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </CardContent>
    </Card>
  );
}

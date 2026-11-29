import { cn } from '@/utils/cn';

import { formatDisplayDate } from '../logic/dates';
import { DOCUMENT_TYPES, type InvoiceData, type Party, type Totals } from '../logic/invoice';
import { formatMoney, formatQuantity, formatUnitPrice } from '../logic/money';

interface InvoiceSheetProps {
  invoice: InvoiceData;
  totals: Totals;
  logoUrl: string | null;
  /** The printed copy: full page width, print-sized type. */
  print?: boolean;
}

function PartyBlock({ party, className }: { party: Party; className?: string }) {
  return (
    <div className={cn('min-w-0 break-words', className)}>
      {party.name !== '' && <p className="font-semibold">{party.name}</p>}
      {party.address !== '' && (
        <p className="whitespace-pre-line text-ink-muted">{party.address}</p>
      )}
      {party.contact !== '' && <p className="text-ink-muted">{party.contact}</p>}
    </div>
  );
}

/**
 * The invoice as it prints: dark ink on white paper in both themes (paper/ink tokens). Used for
 * the live preview and, via the print root, for Print / Save as PDF.
 */
export function InvoiceSheet({ invoice, totals, logoUrl, print = false }: InvoiceSheetProps) {
  const meta = DOCUMENT_TYPES[invoice.type];
  const money = (minor: bigint) => formatMoney(minor, invoice.currency);
  const lineAmounts = new Map(totals.lines.map((line) => [line.id, line.amount]));

  return (
    <article
      aria-label={print ? undefined : `${meta.label} preview`}
      className={cn(
        'bg-paper text-ink',
        print ? 'text-[10.5pt] leading-normal' : 'p-6 text-[12.5px] leading-relaxed sm:p-8',
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          {logoUrl !== null && (
            <img src={logoUrl} alt="" className="mb-3 max-h-16 max-w-48 object-contain" />
          )}
          <PartyBlock party={invoice.from} />
        </div>
        <div className="text-right">
          <h2 className="text-2xl font-bold tracking-wide uppercase">{meta.label}</h2>
          <dl className="mt-2 grid grid-cols-[auto_auto] justify-end gap-x-3 text-ink-muted">
            {invoice.number !== '' && (
              <>
                <dt>No.</dt>
                <dd className="font-medium text-ink">{invoice.number}</dd>
              </>
            )}
            {invoice.issueDate !== '' && (
              <>
                <dt>Date</dt>
                <dd className="text-ink">{formatDisplayDate(invoice.issueDate)}</dd>
              </>
            )}
            {meta.secondDate !== null && invoice.dueDate !== '' && (
              <>
                <dt>{meta.secondDate}</dt>
                <dd className="text-ink">{formatDisplayDate(invoice.dueDate)}</dd>
              </>
            )}
          </dl>
        </div>
      </header>

      {(invoice.billTo.name !== '' ||
        invoice.billTo.address !== '' ||
        invoice.billTo.contact !== '') && (
        <section className="mt-6 break-inside-avoid">
          <h3 className="text-[0.75em] font-semibold tracking-wider text-ink-muted uppercase">
            {invoice.type === 'quotation' ? 'Prepared for' : 'Bill to'}
          </h3>
          <PartyBlock party={invoice.billTo} className="mt-1" />
        </section>
      )}

      <table className="mt-6 w-full border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-ink text-[0.85em] tracking-wide uppercase">
            <th scope="col" className="py-2 pr-3 font-semibold">
              Description
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-semibold">
              Qty
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-semibold">
              Unit price
            </th>
            <th scope="col" className="py-2 text-right font-semibold">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item) => {
            const amount = lineAmounts.get(item.id);
            return (
              <tr
                key={item.id}
                className="break-inside-avoid border-b border-paper-border align-top"
              >
                <td className="py-2 pr-3 break-words whitespace-pre-line">{item.description}</td>
                <td className="py-2 pr-3 text-right tabular-nums">
                  {formatQuantity(item.quantity)}
                </td>
                <td className="py-2 pr-3 text-right whitespace-nowrap tabular-nums">
                  {formatUnitPrice(item.unitPrice, invoice.currency)}
                </td>
                <td className="py-2 text-right whitespace-nowrap tabular-nums">
                  {amount === null || amount === undefined ? '—' : money(amount)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <dl className="mt-4 ml-auto grid w-full max-w-72 break-inside-avoid grid-cols-[1fr_auto] gap-y-1 tabular-nums">
        <dt className="pr-4 text-ink-muted">Subtotal</dt>
        <dd className="text-right">{money(totals.subtotal)}</dd>
        {totals.discount > 0n && (
          <>
            <dt className="pr-4 text-ink-muted">
              Discount{totals.discountPercent !== null ? ` (${totals.discountPercent}%)` : ''}
            </dt>
            <dd className="text-right">{money(-totals.discount)}</dd>
          </>
        )}
        {totals.tax > 0n && (
          <>
            <dt className="pr-4 text-ink-muted">
              {invoice.tax.label.trim() || 'Tax'} ({invoice.tax.rate.trim()}%)
            </dt>
            <dd className="text-right">{money(totals.tax)}</dd>
          </>
        )}
        {totals.shipping > 0n && (
          <>
            <dt className="pr-4 text-ink-muted">{invoice.shipping.label.trim() || 'Shipping'}</dt>
            <dd className="text-right">{money(totals.shipping)}</dd>
          </>
        )}
        <dt className="mt-1 border-t-2 border-ink pt-2 pr-4 text-[1.1em] font-bold">
          {invoice.type === 'receipt' ? 'Total paid' : 'Total'}
        </dt>
        <dd className="mt-1 border-t-2 border-ink pt-2 text-right text-[1.1em] font-bold">
          {money(totals.total)}
        </dd>
      </dl>

      {invoice.notes.trim() !== '' && (
        <section className="mt-8 break-inside-avoid">
          <h3 className="text-[0.75em] font-semibold tracking-wider text-ink-muted uppercase">
            Notes
          </h3>
          <p className="mt-1 break-words whitespace-pre-line">{invoice.notes}</p>
        </section>
      )}
    </article>
  );
}

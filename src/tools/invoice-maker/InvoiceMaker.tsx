import { useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { useRevokeObjectUrls } from '@/hooks/useRevokeObjectUrls';
import { moveItem } from '@/utils/array';
import { downloadText } from '@/utils/download';
import { fromBase64, toBase64 } from '@/utils/encoding';
import { sanitizeFileName } from '@/utils/files';
import { formatBytes } from '@/utils/format';

import { ActionsBar } from './components/ActionsBar';
import { AdjustmentsCard } from './components/AdjustmentsCard';
import { DocumentCard } from './components/DocumentCard';
import { InvoiceSheet } from './components/InvoiceSheet';
import { ItemsCard } from './components/ItemsCard';
import { PartyCard } from './components/PartyCard';
import { PrintRoot } from './components/PrintRoot';
import {
  LOGO_TYPES,
  type LogoType,
  MAX_DRAFT_BYTES,
  MAX_ITEMS,
  MAX_LOGO_BYTES,
  parseDraft,
  serializeDraft,
} from './logic/draft';
import {
  computeTotals,
  createInvoice,
  emptyItem,
  type InvoiceData,
  type LineItem,
  sampleInvoice,
} from './logic/invoice';

interface Logo {
  type: LogoType;
  blob: Blob;
  url: string;
}

const newId = () => crypto.randomUUID();

function isLogoType(type: string): type is LogoType {
  return (LOGO_TYPES as readonly string[]).includes(type);
}

/**
 * Invoice Maker — edit on the left, live paper preview on the right, print or save as PDF via
 * the browser. The invoice lives in React state only; drafts are files the user exports.
 */
export default function InvoiceMaker() {
  const [invoice, setInvoice] = useState<InvoiceData>(() => createInvoice(new Date(), newId));
  const [logo, setLogo] = useState<Logo | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [importErrors, setImportErrors] = useState<readonly string[]>([]);
  useRevokeObjectUrls(logo ? [logo.url] : []);

  const totals = computeTotals(invoice);
  const update = (patch: Partial<InvoiceData>) => {
    setInvoice((current) => ({ ...current, ...patch }));
  };
  const setItems = (change: (items: LineItem[]) => LineItem[]) => {
    setInvoice((current) => ({ ...current, items: change(current.items) }));
  };

  function applyLogo(blob: Blob, type: LogoType) {
    setLogo({ type, blob, url: URL.createObjectURL(blob) });
    setLogoError(null);
  }

  async function exportDraft() {
    const logoDraft = logo
      ? { type: logo.type, base64: toBase64(new Uint8Array(await logo.blob.arrayBuffer())) }
      : null;
    const name = `${sanitizeFileName(invoice.number, 'invoice')}-draft.json`;
    downloadText(serializeDraft(invoice, logoDraft), name, 'application/json');
    setStatus(`Draft exported as ${name}. It contains everything you entered — keep it private.`);
  }

  async function importDraft(file: File) {
    setImportErrors([]);
    if (file.size > MAX_DRAFT_BYTES) {
      setImportErrors([`The file is larger than ${formatBytes(MAX_DRAFT_BYTES)}.`]);
      return;
    }
    const result = parseDraft(await file.text(), newId);
    if (!result.ok) {
      setImportErrors(result.errors);
      return;
    }
    if (result.logo) {
      const bytes = fromBase64(result.logo.base64);
      if (bytes.length > MAX_LOGO_BYTES) {
        setImportErrors([`logo: must be at most ${formatBytes(MAX_LOGO_BYTES)}`]);
        return;
      }
      applyLogo(new Blob([bytes], { type: result.logo.type }), result.logo.type);
    } else {
      setLogo(null);
    }
    setInvoice(result.invoice);
    setStatus(`Imported ${file.name}.`);
  }

  return (
    <div className="flex flex-col gap-6">
      <ActionsBar
        onPrint={() => {
          window.print();
        }}
        onSample={() => {
          setInvoice(sampleInvoice(new Date(), newId));
          setImportErrors([]);
          setStatus('Sample invoice loaded.');
        }}
        onExport={() => {
          void exportDraft();
        }}
        onImport={(file) => {
          void importDraft(file);
        }}
        onReset={() => {
          setInvoice(createInvoice(new Date(), newId));
          setLogo(null);
          setLogoError(null);
          setImportErrors([]);
          setStatus('Invoice reset.');
        }}
      />
      <p role="status" aria-label="Invoice status" className="-mt-3 min-h-4 text-xs text-fg-muted">
        {status}
      </p>
      {importErrors.length > 0 && (
        <Alert variant="danger" role="alert" title="This draft could not be imported">
          <ul className="list-disc pl-4">
            {importErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <DocumentCard
            invoice={invoice}
            onChange={update}
            logoUrl={logo?.url ?? null}
            logoError={logoError}
            onLogoFile={(file) => {
              if (!isLogoType(file.type)) {
                setLogoError('Choose a PNG, JPEG or WebP image.');
              } else if (file.size > MAX_LOGO_BYTES) {
                setLogoError(`The logo must be ${formatBytes(MAX_LOGO_BYTES)} or smaller.`);
              } else {
                applyLogo(file, file.type);
              }
            }}
            onLogoRemove={() => {
              setLogo(null);
            }}
          />
          <PartyCard
            title="From"
            party={invoice.from}
            namePlaceholder="Your name or business"
            onChange={(from) => {
              update({ from });
            }}
          />
          <PartyCard
            title={invoice.type === 'quotation' ? 'Prepared for' : 'Bill to'}
            party={invoice.billTo}
            namePlaceholder="Client name or business"
            onChange={(billTo) => {
              update({ billTo });
            }}
          />
          <ItemsCard
            items={invoice.items}
            totals={totals}
            currency={invoice.currency}
            canAdd={invoice.items.length < MAX_ITEMS}
            onChange={(id, patch) => {
              setItems((items) =>
                items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
              );
            }}
            onAdd={() => {
              setItems((items) => [...items, emptyItem(newId())]);
            }}
            onDuplicate={(id) => {
              const copyId = newId();
              setItems((items) =>
                items.flatMap((item) =>
                  item.id === id ? [item, { ...item, id: copyId }] : [item],
                ),
              );
            }}
            onMove={(id, offset) => {
              setItems((items) => [
                ...moveItem(
                  items,
                  items.findIndex((item) => item.id === id),
                  offset,
                ),
              ]);
            }}
            onRemove={(id) => {
              setItems((items) => items.filter((item) => item.id !== id));
            }}
          />
          <AdjustmentsCard invoice={invoice} totals={totals} onChange={update} />
        </div>

        <div className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-20">
          <p className="text-sm font-medium text-fg">Preview</p>
          <div className="relative overflow-x-auto rounded-xl border border-border shadow-sm">
            <InvoiceSheet invoice={invoice} totals={totals} logoUrl={logo?.url ?? null} />
          </div>
          <p className="text-xs text-fg-muted">
            Print / Save as PDF prints only this sheet. In the print dialog, choose “Save as PDF”
            and turn off “Headers and footers” for a clean page.
          </p>
        </div>
      </div>

      <PrintRoot>
        <InvoiceSheet invoice={invoice} totals={totals} logoUrl={logo?.url ?? null} print />
      </PrintRoot>
    </div>
  );
}

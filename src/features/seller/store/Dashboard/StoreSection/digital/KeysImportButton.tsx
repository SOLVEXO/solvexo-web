import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import client from '@/api/client';
import { errorMessage } from '@/api/errorMessage';
import { downloadTextFile } from '@/utils/csvFile';
import { Button } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';

interface KeysResult {
  dryRun: boolean; total: number; added: number; duplicates: number; invalid: number; servedWaitingOrders: number;
  perProduct: { product: string; keys: number; added: number; duplicates: number; invalid: number }[];
  unknownProducts: { product: string; keys: number }[];
  keysWithUnknownProduct: number; notice?: string;
}

/** Bulk key upload for game keys / voucher codes (CSV: Product, Key). The server never sends a key back, only counts. */
export function KeysImportButton({ storeId, onDone }: { storeId: string; onDone?: () => void }) {
  const base = `/api/licenses/store/${storeId}`;
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<KeysResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const close = () => { setOpen(false); setFile(null); setResult(null); setError(''); };

  async function template() {
    try {
      const res = (await client.get(`${base}/stock-import/template`)) as { data: { filename: string; csv: string } };
      downloadTextFile(res.data.filename, res.data.csv);
    } catch (e) { setError(errorMessage(e)); }
  }

  async function send(dryRun: boolean) {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (dryRun) fd.append('dryRun', 'true');
      const res = (await client.post(`${base}/stock-import`, fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120_000 })) as { data: KeysResult };
      setResult(res.data);
      if (!dryRun) onDone?.();
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <>
      <Button size="sm" variant="outline" icon={<Upload size={14} />} onClick={() => setOpen(true)}>Import keys (CSV)</Button>
      {open && (
        <Modal onClose={close} title="Import keys" width={560} footer={<Button variant="primary" onClick={close}>Close</Button>}>
          <div className="flex flex-col gap-3 text-[13px] text-carbon">
            <p className="m-0">Upload a CSV with two columns: <b>Product</b> (name of a product that has Key Stock switched on) and <b>Key</b>. Keys are stored encrypted and are never shown again in full. Duplicate keys are skipped.</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => void template()}>Download template</Button>
              <Button size="sm" variant="outline" onClick={() => input.current?.click()}>{file ? file.name : 'Choose CSV file'}</Button>
              <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); e.target.value = ''; }} />
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={!file || busy} onClick={() => void send(true)}>Check file</Button>
              <Button size="sm" variant="primary" disabled={!file || busy} onClick={() => void send(false)}>{busy ? 'Working…' : 'Import'}</Button>
            </div>
            {error && <p role="alert" className="m-0 text-error">{error}</p>}
            {result && (
              <div role="status" className="flex flex-col gap-1.5 rounded-lg border border-bone p-3">
                <p className="m-0 font-semibold">{result.dryRun ? 'Check result (nothing saved yet)' : 'Imported'}</p>
                <p className="m-0">{result.added} {result.dryRun ? 'will be added' : 'added'} · {result.duplicates} duplicate · {result.invalid} invalid{result.servedWaitingOrders ? ` · ${result.servedWaitingOrders} waiting order(s) served` : ''}</p>
                {result.perProduct.map((p) => <p key={p.product} className="m-0 text-slate">{p.product}: {p.added} of {p.keys} added</p>)}
                {result.keysWithUnknownProduct > 0 && (
                  <p className="m-0 text-error">{result.keysWithUnknownProduct} key(s) NOT saved — product not found or Key Stock is off: {result.unknownProducts.map((u) => u.product).join(', ')}</p>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}

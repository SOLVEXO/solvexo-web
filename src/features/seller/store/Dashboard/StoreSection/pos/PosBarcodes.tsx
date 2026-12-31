import { useState } from 'react';
import { Button, Card } from '@/components/comman/ui';
import { posStore, type PosBarcodeBulk } from '@/api/services/posStore';
import { Confirm } from './posCommon';
import { errText } from './posFormat';

type Preview = Extract<PosBarcodeBulk, { dryRun: true }>;

/** Owner only: give every item without a barcode an in-store EAN-13. Counted first; nothing is written until confirmed. */
export function PosBarcodes({ storeId }: { storeId: string }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  async function count() {
    setBusy(true); setError(''); setResult('');
    try { setPreview(await posStore.bulkBarcodes(storeId, { dryRun: true }) as Preview); }
    catch (e) { setError(errText(e)); } finally { setBusy(false); }
  }

  async function generate() {
    if (!preview) return;
    try {
      const r = await posStore.bulkBarcodes(storeId, { dryRun: false, expectedCount: preview.count });
      if (!r.dryRun) setResult(`${r.generated} barcodes created.${r.skipped ? ` ${r.skipped} skipped.` : ''}${r.remaining ? ` ${r.remaining} still without a barcode: run it again.` : ''}`);
      setPreview(null);
    } catch (e) {
      // The number of items changed since the count: show the new count and ask again.
      if ((e as { apiCode?: string }).apiCode === 'COUNT_CHANGED') { await count(); }
      throw e;
    }
  }

  return (
    <Card padding="md">
      <h3 className="m-0 mb-1 text-[14px] font-semibold text-carbon">Generate missing barcodes</h3>
      <p className="m-0 mb-3 text-[12px] text-slate">Items that already have a barcode are never changed.</p>
      <Button size="sm" variant="outline" onClick={() => void count()} disabled={busy}>{busy ? 'Counting...' : 'Count items without a barcode'}</Button>
      {preview && (
        <div className="mt-3 flex flex-col items-start gap-2 text-[13px] text-carbon">
          <p className="m-0">{preview.count === 0 ? 'Every item already has a barcode.' : `${preview.count} items have no barcode. This run creates ${preview.willProcess}.`}</p>
          {preview.count > 0 && <Button size="sm" onClick={() => setConfirm(true)}>Create {preview.willProcess} barcodes</Button>}
        </div>
      )}
      {result && <p role="status" className="m-0 mt-3 text-[13px] text-carbon">{result}</p>}
      {error && <p role="alert" className="m-0 mt-3 text-[13px] text-error">{error}</p>}
      {confirm && preview && <Confirm title={`Create ${preview.willProcess} barcodes?`} text="The new numbers are saved to your products and recorded in the audit log." confirmLabel="Create" danger={false}
        onClose={() => setConfirm(false)} onConfirm={generate} />}
    </Card>
  );
}

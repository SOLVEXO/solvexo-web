import { useRef, useState } from 'react';
import { Button, Card, Input, Select, Textarea } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { posStore, type PosStoreSettings, type PosStoreSettingsPatch } from '@/api/services/posStore';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText } from './posFormat';
import { changedKeys } from './posSettingsDiff';
import { SwitchRow } from './PosSwitchRow';

const SHOW = [
  ['showLogo', 'Logo'], ['showStoreAddress', 'Store address'], ['showTaxId', 'Tax number'], ['showTaxBreakdown', 'Tax breakdown'],
  ['showQr', 'QR code (online receipt)'], ['showCashierName', 'Cashier name'], ['showCustomerName', 'Customer name'],
  ['showLoyaltyBalance', 'Loyalty points balance'], ['showBarcode', 'Sale barcode'],
] as const;

/** Owner only: what the till prints, the receipt logo and how long the online receipt link works. */
export function PosReceiptDesign({ storeId, logo }: { storeId: string; logo: boolean }) {
  const { data, error, loading, reload } = useApi(() => posStore.settings(storeId), `pos-store-settings:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return <Card padding="md"><p className="m-0 text-[13px] text-slate">Loading...</p></Card>;
  return <Form key={JSON.stringify(data)} storeId={storeId} saved={data} logo={logo} onSaved={reload} />;
}

function Form({ storeId, saved, logo, onSaved }: { storeId: string; saved: PosStoreSettings; logo: boolean; onSaved: () => void }) {
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [flags, setFlags] = useState(() => Object.fromEntries(SHOW.map(([k]) => [k, saved.receipt[k]])) as Record<(typeof SHOW)[number][0], boolean>);
  const [paper, setPaper] = useState(saved.receipt.defaultPaperWidth);
  const [promo, setPromo] = useState(saved.receipt.promoText ?? '');
  const [days, setDays] = useState(saved.receiptLinks.custom === null ? '' : String(saved.receiptLinks.custom));
  const [confirm, setConfirm] = useState<PosStoreSettingsPatch | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  function review() {
    setError('');
    const custom = days.trim() === '' ? null : Number(days);
    if (custom !== null && (!Number.isInteger(custom) || custom < saved.receiptLinks.minDays || custom > 3650)) {
      setError(`Receipt link days must be ${saved.receiptLinks.minDays} to 3650, or empty.`); return;
    }
    const receipt = changedKeys<Record<string, unknown>>(
      { ...Object.fromEntries(SHOW.map(([k]) => [k, saved.receipt[k]])), defaultPaperWidth: saved.receipt.defaultPaperWidth, promoText: saved.receipt.promoText ?? '' },
      { ...flags, defaultPaperWidth: paper, promoText: promo },
    ) as PosStoreSettingsPatch['receipt'];
    const patch: PosStoreSettingsPatch = {
      ...(receipt ? { receipt } : {}),
      ...(custom !== saved.receiptLinks.custom ? { receiptLinks: { days: custom } } : {}),
    };
    if (!Object.keys(patch).length) { setError('Nothing to save.'); return; }
    setConfirm(patch);
  }

  async function upload(f: File | undefined) {
    if (!f) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) { setError('The logo must be a PNG, JPEG or WebP image.'); return; }
    if (f.size > 2 * 1024 * 1024) { setError('The logo can be at most 2 MB.'); return; }
    setUploading(true); setError('');
    try { await posStore.uploadLogo(storeId, f); toast.success('Receipt logo saved'); onSaved(); }
    catch (e) { setError(errText(e)); } finally { setUploading(false); }
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))] gap-4">
      <Card padding="md">
        <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Printed on the receipt</h3>
        <div className="flex flex-col gap-3">
          {SHOW.map(([key, label]) => <SwitchRow key={key} label={label} checked={flags[key]} onChange={(v) => setFlags((f) => ({ ...f, [key]: v }))} />)}
          <Select aria-label="Paper width" value={String(paper)} onChange={(e) => setPaper(Number(e.target.value) as 58 | 80)}>
            <option value="80">80 mm paper</option><option value="58">58 mm paper</option>
          </Select>
          <Textarea label="Promotion line" rows={2} value={promo} maxLength={200} onChange={(e) => setPromo(e.target.value)} />
        </div>
      </Card>
      <div className="flex flex-col gap-4">
        {logo && (
          <Card padding="md">
            <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Receipt logo</h3>
            {saved.receipt.logoUrl
              ? <img src={saved.receipt.logoUrl} alt="Receipt logo" className="mb-3 max-h-24 max-w-full rounded border border-silver/40 object-contain p-2" />
              : <p className="m-0 mb-3 text-[13px] text-slate">No logo yet.</p>}
            <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Receipt logo file"
              onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={uploading} onClick={() => file.current?.click()}>{uploading ? 'Uploading...' : 'Upload logo'}</Button>
              {saved.receipt.logoUrl && <Button size="sm" variant="danger" onClick={() => setRemoveLogo(true)}>Remove</Button>}
            </div>
            <p className="m-0 mt-2 text-[12px] text-slate">PNG, JPEG or WebP, up to 2 MB. The till prints it in black and white.</p>
          </Card>
        )}
        <Card padding="md">
          <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Online receipt link</h3>
          <Input label="Keep the link working for (days)" inputMode="numeric" value={days} placeholder={String(saved.receiptLinks.days)} onChange={(e) => setDays(e.target.value.replace(/\D/g, ''))} />
          <p className="m-0 mt-1 text-[12px] text-slate">Empty = your return window, at least {saved.receiptLinks.minDays} days. Now: {saved.receiptLinks.days} days.</p>
        </Card>
      </div>
      <div className="col-span-full flex flex-col gap-2">
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
        <div><Button size="sm" onClick={review}>Save settings</Button></div>
      </div>
      {confirm && <Confirm title="Save receipt settings?" text="The change applies to every till of this store and is recorded in the audit log." confirmLabel="Save" danger={false} onClose={() => setConfirm(null)}
        onConfirm={async () => { await posStore.updateSettings(storeId, confirm); toast.success('Receipt settings saved'); onSaved(); }} />}
      {removeLogo && <Confirm title="Remove the receipt logo?" text="Receipts will print without it." confirmLabel="Remove" onClose={() => setRemoveLogo(false)}
        onConfirm={async () => { await posStore.removeLogo(storeId); toast.success('Receipt logo removed'); onSaved(); }} />}
    </div>
  );
}

import { useState } from 'react';
import { Button, Card, Input, Select } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { posStore, type PosLabelData, type PosLabelSize, type PosLabelTemplate } from '@/api/services/posStore';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { SwitchRow } from './PosSwitchRow';
import { labelError } from './posLabels.util';

const FIELDS = [
  ['showStoreName', 'Store name'], ['showVariant', 'Variant'], ['showPrice', 'Price'], ['showSku', 'SKU'], ['showExpiry', 'Expiry date'], ['showLot', 'Lot number'],
] as const;

const newTemplate = (): PosLabelTemplate => ({ name: '', widthMm: 50, heightMm: 30, barcodeType: 'ean13', isDefault: false, showStoreName: true, showVariant: true, showPrice: true, showSku: false, showExpiry: false, showLot: false });

/** Owner only: the label designs every till prints. */
export function PosLabels({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posStore.labels(storeId), `pos-labels:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return <Card padding="md"><p className="m-0 text-[13px] text-slate">Loading...</p></Card>;
  return <Form key={JSON.stringify(data)} storeId={storeId} saved={data} onSaved={reload} />;
}

function Preview({ t }: { t: PosLabelTemplate }) {
  return (
    <div aria-label={`Preview of ${t.name || 'new template'}`} className="mt-3 flex flex-col items-center justify-center gap-1 overflow-hidden rounded border border-carbon/30 bg-white p-1 text-center text-[11px] leading-tight text-carbon"
      style={{ width: `${Math.max(10, Math.min(110, t.widthMm)) * 3}px`, height: `${Math.max(10, Math.min(120, t.heightMm)) * 3}px`, maxWidth: '100%' }}>
      {t.showStoreName && <span className="font-semibold">Store name</span>}
      <span>Product name</span>
      {t.showVariant && <span>Large / Red</span>}
      <span aria-hidden className="h-7 w-3/4 shrink-0" style={{ background: 'repeating-linear-gradient(90deg,#111 0 2px,#fff 2px 4px,#111 4px 5px,#fff 5px 8px)' }} />
      {t.showPrice && <span className="font-semibold">Price</span>}
      {t.showSku && <span>SKU</span>}
      {(t.showExpiry || t.showLot) && <span>{[t.showExpiry && 'EXP', t.showLot && 'LOT'].filter(Boolean).join('  ')}</span>}
    </div>
  );
}

function Form({ storeId, saved, onSaved }: { storeId: string; saved: PosLabelData; onSaved: () => void }) {
  const toast = useToast();
  const [templates, setTemplates] = useState(saved.templates);
  const [sizes, setSizes] = useState(saved.sizes);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const edit = (i: number, patch: Partial<PosLabelTemplate>) => setTemplates((all) => all.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  const editSize = (i: number, patch: Partial<PosLabelSize>) => setSizes((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  return (
    <div className="flex flex-col gap-4">
      {templates.length === 0 && <p className="m-0 text-[13px] text-slate">No label designs yet: the tills use their built-in one.</p>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,400px),1fr))] gap-4">
        {templates.map((t, i) => (
          <Card padding="md" key={t.id ?? `new-${i}`}>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Input label="Template name" value={t.name} maxLength={40} onChange={(e) => edit(i, { name: e.target.value })} /></div>
              <Input label="Width (mm)" type="number" step="0.1" value={String(t.widthMm)} onChange={(e) => edit(i, { widthMm: Number(e.target.value) })} />
              <Input label="Height (mm)" type="number" step="0.1" value={String(t.heightMm)} onChange={(e) => edit(i, { heightMm: Number(e.target.value) })} />
              <Select label="Barcode" value={t.barcodeType} onChange={(e) => edit(i, { barcodeType: e.target.value as 'ean13' | 'code128' })}>
                <option value="ean13">EAN-13</option><option value="code128">Code 128</option>
              </Select>
              {sizes.length > 0 && (
                <Select label="Use a saved size" value="" onChange={(e) => { const s = sizes[Number(e.target.value)]; if (s) edit(i, { widthMm: s.widthMm, heightMm: s.heightMm }); }}>
                  <option value="">Choose...</option>
                  {sizes.map((s, j) => <option key={j} value={j}>{s.name || `${s.widthMm} x ${s.heightMm}`}</option>)}
                </Select>
              )}
            </div>
            <div className="mt-3 flex flex-col gap-2">
              {FIELDS.map(([key, label]) => <SwitchRow key={key} label={label} checked={t[key]} onChange={(v) => edit(i, { [key]: v })} />)}
              <SwitchRow label="Default template" checked={t.isDefault} onChange={(v) => setTemplates((all) => all.map((x, j) => ({ ...x, isDefault: j === i && v })))} />
            </div>
            <Preview t={t} />
            <div className="mt-3"><Button size="xs" variant="ghost" onClick={() => setTemplates((all) => all.filter((_, j) => j !== i))}>Remove template</Button></div>
          </Card>
        ))}
      </div>
      <Card padding="md">
        <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Saved label sizes</h3>
        <div className="flex flex-col gap-3">
          {sizes.map((s, i) => (
            <div key={s.id ?? `new-${i}`} className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
              <Input label="Name" value={s.name} maxLength={40} onChange={(e) => editSize(i, { name: e.target.value })} />
              <Input label="Width" type="number" step="0.1" value={String(s.widthMm)} onChange={(e) => editSize(i, { widthMm: Number(e.target.value) })} />
              <Input label="Height" type="number" step="0.1" value={String(s.heightMm)} onChange={(e) => editSize(i, { heightMm: Number(e.target.value) })} />
              <Input label="Gap" type="number" step="0.1" value={String(s.gapMm)} onChange={(e) => editSize(i, { gapMm: Number(e.target.value) })} />
              <Button size="xs" variant="ghost" onClick={() => setSizes((all) => all.filter((_, j) => j !== i))}>Remove</Button>
            </div>
          ))}
          {sizes.length < 30 && <div><Button size="xs" variant="outline" onClick={() => setSizes((all) => [...all, { name: '', widthMm: 50, heightMm: 30, gapMm: 2 }])}>Add size</Button></div>}
        </div>
      </Card>
      {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {templates.length < 20 && <Button size="sm" variant="outline" onClick={() => setTemplates((all) => [...all, newTemplate()])}>Add template</Button>}
        <Button size="sm" onClick={() => { const problem = labelError(templates, sizes); setError(problem); if (!problem) setConfirm(true); }}>Save labels</Button>
      </div>
      {confirm && <Confirm title="Save the label designs?" text="They replace the designs on every till of this store." confirmLabel="Save" danger={false} onClose={() => setConfirm(false)}
        onConfirm={async () => { await posStore.saveLabels(storeId, { templates, sizes }); toast.success('Labels saved'); onSaved(); }} />}
    </div>
  );
}

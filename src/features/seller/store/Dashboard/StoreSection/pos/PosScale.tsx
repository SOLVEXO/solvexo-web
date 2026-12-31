import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Input, Select } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { posStore, type PosScaleData, type PosScaleRule } from '@/api/services/posStore';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { SwitchRow } from './PosSwitchRow';
import { scaleRulesError } from './posScale.util';

const NEW_RULE: PosScaleRule = { prefix: '23', mode: 'weight', itemDigits: 5, valueDigits: 5, innerCheck: false, weightUnitGrams: 1, priceDecimals: 2 };

/** Owner only: how the till reads the labels a weighing scale prints, and which product barcodes clash with them. */
export function PosScale({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posStore.scale(storeId), `pos-scale:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return <Card padding="md"><p className="m-0 text-[13px] text-slate">Loading...</p></Card>;
  return <Form key={JSON.stringify(data)} storeId={storeId} saved={data} onSaved={reload} />;
}

function Form({ storeId, saved, onSaved }: { storeId: string; saved: PosScaleData; onSaved: () => void }) {
  const toast = useToast();
  const [rules, setRules] = useState<PosScaleRule[]>(saved.rules);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const edit = (i: number, patch: Partial<PosScaleRule>) => setRules((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const num = (text: string) => Number(text.replace(/\D/g, ''));

  return (
    <div className="flex flex-col gap-4">
      {saved.isDefault && <p className="m-0 text-[12px] text-slate">These are the standard rules. Change them only if your scale prints labels differently.</p>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,360px),1fr))] gap-4">
        {rules.map((r, i) => (
          <Card padding="md" key={i}>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Prefix (2 digits)" inputMode="numeric" maxLength={2} value={r.prefix} onChange={(e) => edit(i, { prefix: e.target.value.replace(/\D/g, '') })} />
              <Select label="The label carries" value={r.mode} onChange={(e) => edit(i, { mode: e.target.value as 'weight' | 'price' })}>
                <option value="weight">Weight</option><option value="price">Price</option>
              </Select>
              <Input label="Item digits" inputMode="numeric" value={String(r.itemDigits)} onChange={(e) => edit(i, { itemDigits: num(e.target.value) })} />
              <Input label="Value digits" inputMode="numeric" value={String(r.valueDigits)} onChange={(e) => edit(i, { valueDigits: num(e.target.value) })} />
              {r.mode === 'weight'
                ? <Input label="Grams per unit" inputMode="numeric" value={String(r.weightUnitGrams)} onChange={(e) => edit(i, { weightUnitGrams: num(e.target.value) })} />
                : <Input label="Price decimals" inputMode="numeric" value={String(r.priceDecimals)} onChange={(e) => edit(i, { priceDecimals: num(e.target.value) })} />}
            </div>
            <div className="mt-3"><SwitchRow label="Has an inner check digit" checked={r.innerCheck} onChange={(v) => edit(i, { innerCheck: v })} /></div>
            <div className="mt-3"><Button size="xs" variant="ghost" onClick={() => setRules((all) => all.filter((_, j) => j !== i))}>Remove rule</Button></div>
          </Card>
        ))}
      </div>
      {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {rules.length < 6 && <Button size="sm" variant="outline" onClick={() => setRules((all) => [...all, NEW_RULE])}>Add rule</Button>}
        <Button size="sm" onClick={() => { const problem = scaleRulesError(rules); setError(problem); if (!problem) setConfirm(true); }}>Save rules</Button>
      </div>
      <Card padding="md">
        <h3 className="m-0 mb-1 text-[14px] font-semibold text-carbon">Barcode collisions ({saved.collisions.length})</h3>
        <p className="m-0 mb-2 text-[12px] text-slate">These product barcodes start with a scale prefix, so the till would read them as scale labels. Change the barcode or the prefix.</p>
        {saved.collisions.length === 0 ? <p className="m-0 text-[13px] text-carbon">None.</p> : (
          <ul className="m-0 flex max-h-[260px] list-none flex-col gap-1 overflow-y-auto p-0 text-[13px] text-carbon">
            {saved.collisions.map((c) => <li key={c.variantId}><Link className="text-brand-orange underline" to={`/store/${storeId}/products/edit/${c.productId}`}>{c.sku ?? 'Item'}</Link> <span className="text-slate">{c.barcode}</span></li>)}
          </ul>
        )}
      </Card>
      {confirm && <Confirm title="Save the scale rules?" text="Every till of this store reads weighed labels with these rules from its next sync." confirmLabel="Save" danger={false} onClose={() => setConfirm(false)}
        onConfirm={async () => { await posStore.saveScale(storeId, rules); toast.success('Scale rules saved'); onSaved(); }} />}
    </div>
  );
}

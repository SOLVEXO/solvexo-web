import { Button, Field, Input, Select, TimeField } from '@/components/comman/ui';
import type { PosPromoForm } from './posPromotion.util';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The point-of-sale part of an automatic discount. */
export function PosPromotionFields({ value, onChange, currency }: { value: PosPromoForm; onChange: (v: PosPromoForm) => void; currency: string }) {
  const set = (patch: Partial<PosPromoForm>) => onChange({ ...value, ...patch });
  const check = (label: string, checked: boolean, on: (v: boolean) => void, disabled = false) => (
    <label className="flex items-center gap-2 text-[13px] text-carbon cursor-pointer">
      <input type="checkbox" className="accent-brand-orange" checked={checked} disabled={disabled} onChange={(e) => on(e.target.checked)} /> {label}
    </label>
  );
  return (
    <div className="mb-[14px] rounded-lg border border-bone p-3">
      <p className="m-0 mb-2 text-[13px] font-semibold text-carbon">Point of sale</p>
      <Field label="Offer type on the till">
        <Select value={value.kind} onChange={(e) => set({ kind: e.target.value as PosPromoForm['kind'] })}>
          <option value="standard">Same as above</option>
          <option value="quantity_tier">Buy more, save more (quantity steps)</option>
          <option value="bundle_price">Bundle price (any N for one price)</option>
          <option value="time_window">Only at certain hours</option>
        </Select>
      </Field>

      {value.kind === 'quantity_tier' && (
        <div className="mb-3 flex flex-col gap-2">
          {value.tiers.map((t, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
              <Input label="From quantity" inputMode="numeric" value={t.minQty} onChange={(e) => set({ tiers: value.tiers.map((x, j) => (j === i ? { ...x, minQty: e.target.value } : x)) })} />
              <Input label="Percent off" inputMode="decimal" value={t.percent} onChange={(e) => set({ tiers: value.tiers.map((x, j) => (j === i ? { ...x, percent: e.target.value } : x)) })} />
              <Button size="xs" variant="ghost" onClick={() => set({ tiers: value.tiers.filter((_, j) => j !== i) })}>Remove</Button>
            </div>
          ))}
          <div><Button size="xs" variant="outline" onClick={() => set({ tiers: [...value.tiers, { minQty: '', percent: '' }] })}>Add a step</Button></div>
        </div>
      )}
      {value.kind === 'bundle_price' && (
        <div className="mb-3 grid grid-cols-2 gap-2">
          <Input label="Items in a bundle" inputMode="numeric" value={value.bundleQty} onChange={(e) => set({ bundleQty: e.target.value })} />
          <Input label={`Bundle price (${currency})`} inputMode="decimal" value={value.bundlePrice} onChange={(e) => set({ bundlePrice: e.target.value })} />
        </div>
      )}
      {value.kind === 'time_window' && (
        <div className="mb-3 flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d, i) => <span key={d}>{check(d, value.days.includes(i), (on) => set({ days: on ? [...value.days, i].sort() : value.days.filter((x) => x !== i) }))}</span>)}
          </div>
          <p className="m-0 text-[12px] text-slate">No day ticked = every day. Hours are in the store's time zone.</p>
          <div className="grid grid-cols-2 gap-2">
            <TimeField label="From" value={value.fromTime} onChange={(e) => set({ fromTime: e.target.value })} />
            <TimeField label="To" value={value.toTime} onChange={(e) => set({ toTime: e.target.value })} />
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        {check('Till only (not offered on the online store)', value.kind !== 'standard' || value.onlyPos, (v) => set({ onlyPos: v }), value.kind !== 'standard')}
        {check('Exclusive: cannot be combined with a code or another offer', value.exclusive, (v) => set({ exclusive: v }))}
      </div>
      <p className="m-0 mt-2 text-[12px] text-slate">Without "Exclusive", a discount code and an automatic offer are added together. Offers with quantity steps, bundles or hours work on the till only.</p>
    </div>
  );
}

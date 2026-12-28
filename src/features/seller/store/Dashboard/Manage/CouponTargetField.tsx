import { useState } from 'react';
import { Button, Field, Input } from '@/components/comman/ui';
import { EntityPickerModal } from '@/features/seller/store/Dashboard/OnlineStore/builder/EntityPickerModal';
import { COUNTRY_OPTIONS } from '@/utils/countries';

export type TargetKind = 'products' | 'collections';

/** "Specific products / collections" chooser of a discount code: how many are chosen + the shared picker. */
export function CouponTargetField({ storeId, kind, ids, onChange }: { storeId: string; kind: TargetKind; ids: string[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const noun = kind === 'products' ? 'product' : 'collection';
  return (
    <Field label={kind === 'products' ? 'Products' : 'Collections'} required>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12.5px] text-slate">{ids.length ? `${ids.length} ${noun}${ids.length === 1 ? '' : 's'} chosen` : `No ${noun} chosen yet`}</span>
        <Button variant="outline" onClick={() => setOpen(true)}>{ids.length ? 'Change' : 'Browse'}</Button>
      </div>
      {open && (
        <EntityPickerModal
          open mode={kind} storeId={storeId} multiple initialSelectedIds={ids}
          onClose={() => setOpen(false)}
          onConfirm={next => { onChange(next); setOpen(false); }}
        />
      )}
    </Field>
  );
}

/** Countries a free-shipping code covers. Nothing ticked = every country. */
export function CountryMultiSelect({ value, onChange }: { value: string[]; onChange: (codes: string[]) => void }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const rows = COUNTRY_OPTIONS.filter(c => !q || c.name.toLowerCase().includes(q));
  const toggle = (code: string) => onChange(value.includes(code) ? value.filter(c => c !== code) : [...value, code]);
  return (
    <Field label="Countries" hint={value.length ? `${value.length} chosen` : 'All countries. Tick some to limit the free delivery to them.'}>
      <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search countries" aria-label="Search countries" />
      <div className="mt-2 max-h-[150px] overflow-y-auto border border-bone rounded-lg" data-lenis-prevent>
        {rows.map(c => (
          <label key={c.code} className="flex items-center gap-2 px-3 py-[6px] text-[13px] text-carbon cursor-pointer hover:bg-cream">
            <input type="checkbox" className="accent-brand-orange" checked={value.includes(c.code)} onChange={() => toggle(c.code)} />
            {c.name}
          </label>
        ))}
      </div>
    </Field>
  );
}

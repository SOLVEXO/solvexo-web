import { useState } from 'react';
import { Button } from '@/components/comman/ui/Button';
import { Select } from '@/components/comman/ui';
import { CollectionsCell } from './ListCells';
import type { ProductLists } from './useProductLists';

const KEEP = '__keep__';
const box = 'w-[170px]';

/**
 * "Apply to selected": one choice for many products at once. Only the fields the seller touched are
 * written; everything else stays as it is. Choices come from the store's real lists.
 */
export function ApplyToSelectedBar({
  count, lists, onApply, onClear,
}: {
  count: number;
  lists: ProductLists;
  onApply: (patch: Record<string, string>) => void;
  onClear: () => void;
}) {
  const [patch, setPatch] = useState<Record<string, string>>({});
  const set = (key: string, value: string) => setPatch(p => {
    const next = { ...p, [key]: value };
    // A new category invalidates the subcategory of the old one.
    if (key === 'Product Category') next['Subcategory'] = '';
    return next;
  });
  const touched = Object.keys(patch).length > 0;
  const children = lists.categories.find(c => c.name === patch['Product Category'])?.children ?? [];
  const noop = () => undefined;

  const apply = () => { onApply(patch); setPatch({}); };

  const field = (label: string, key: string, options: string[]) => (
    <Select
      label={label}
      variant="filter"
      wrapperClassName={box}
      className="w-full"
      value={key in patch ? patch[key] : KEEP}
      placeholder="Keep as is"
      onValueChange={v => set(key, v)}
      options={[{ value: '', label: '— clear —' }, ...options.map(o => ({ value: o, label: o }))]}
    />
  );

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-[10px] border border-brand-orange/40 bg-brand-pale-orange px-3 py-2.5" role="region" aria-label="Apply to selected products">
      <p className="text-[12.5px] font-semibold text-charcoal self-center">{count} selected — apply to all:</p>
      {field('Category', 'Product Category', lists.categories.map(c => c.name))}
      {patch['Product Category'] && field('Subcategory', 'Subcategory', children)}
      <div className={`flex flex-col gap-1 ${box}`}>
        <span className="text-[12px] font-medium text-charcoal">Collections</span>
        <div className="rounded-md border border-bone bg-white px-1 py-1.5 text-[12px]">
          <CollectionsCell value={patch['Collections'] ?? ''} options={lists.collections} onChange={v => set('Collections', v)} inputRef={noop} onKeyDown={noop} />
        </div>
      </div>
      {field('Status', 'Status', ['active', 'draft', 'archived'])}
      {field('Supplier', 'Supplier', lists.suppliers)}
      {field('Shipping profile', 'Shipping Profile', lists.shippingProfiles)}
      <div className="flex gap-2 ml-auto self-center">
        <Button variant="ghost" size="sm" onClick={() => { setPatch({}); onClear(); }}>Clear selection</Button>
        <Button variant="primary" size="sm" disabled={!touched} onClick={apply}>Apply</Button>
      </div>
    </div>
  );
}

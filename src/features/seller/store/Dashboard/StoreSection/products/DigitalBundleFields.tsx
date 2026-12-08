import { useEffect, useState } from 'react';
import { apiGetStoreInventory, type InventoryProduct } from '@/api/services/product';

/** "Digital bundle": the buyer of this product also gets every ticked digital product of the store. */
export function DigitalBundleFields({ storeId, productId, value, onChange }: { storeId: string; productId?: string; value: string[]; onChange: (v: string[]) => void }) {
  const [items, setItems] = useState<InventoryProduct[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => {
    let alive = true;
    apiGetStoreInventory(storeId, 1, 100, { type: 'digital', q: q || undefined })
      .then((res) => { if (alive) { setItems(res.data.products.filter((p) => p.productId !== productId)); setFailed(false); } })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [storeId, productId, q]);

  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const known = new Set((items ?? []).map((p) => p.productId));
  const missing = value.filter((id) => !known.has(id));

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[12.5px] font-medium">Bundle (optional)</p>
      <p className="text-[12px] text-slate">Tick the digital products that come with this one. A buyer gets all of them in their library. Leave empty for a normal product.</p>
      <input aria-label="Search your digital products" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your digital products" className="w-full h-9 px-3 rounded-lg border border-bone text-[13px] bg-white text-carbon outline-none focus:ring-2 focus:ring-brand-orange/30" />
      {failed && <p role="alert" className="text-[12px] text-error">Could not load your products. Change the search to retry.</p>}
      {items === null && !failed && <p className="text-[12px] text-slate">Loading...</p>}
      {items && items.length === 0 && <p className="text-[12px] text-slate">No other digital products found.</p>}
      <div className="max-h-48 overflow-auto flex flex-col gap-1">
        {items?.map((p) => (
          <label key={p.productId} className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={value.includes(p.productId)} onChange={() => toggle(p.productId)} /> {p.name}
          </label>
        ))}
        {missing.length > 0 && <p className="text-[12px] text-slate">{missing.length} selected product(s) are not in this list; they stay in the bundle until you untick them in the search.</p>}
      </div>
      {value.length > 0 && <p className="text-[12px] text-slate">{value.length} product(s) in this bundle.</p>}
    </div>
  );
}

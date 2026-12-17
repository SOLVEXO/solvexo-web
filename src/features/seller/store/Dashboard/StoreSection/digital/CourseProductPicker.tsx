import { useEffect, useState } from 'react';
import { Select } from '@/components/comman/ui';
import { apiGetStoreInventory, type InventoryProduct } from '@/api/services/product';

/** Pick the digital product that sells a course (instead of typing its id). Empty = not sold through a product. */
export function CourseProductPicker({ storeId, value, onChange }: { storeId: string; value: string; onChange: (id: string) => void }) {
  const [items, setItems] = useState<InventoryProduct[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    apiGetStoreInventory(storeId, 1, 100, { type: 'digital' })
      .then((res) => { if (alive) { setItems(res.data.products); setFailed(false); } })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [storeId, attempt]);

  const known = (items ?? []).some((p) => p.productId === value);

  return (
    <label className="text-[12px] md:col-span-2">
      Sold by product (optional: buyers of this digital product get the course)
      <Select aria-label="Sold by product" value={value} disabled={items === null && !failed} onChange={(e) => onChange(e.target.value)}>
        <option value="">Not sold through a product</option>
        {value && !known && <option value={value}>Selected product (not in the first 100 results)</option>}
        {items?.map((p) => <option key={p.productId} value={p.productId}>{p.name}</option>)}
      </Select>
      {items === null && !failed && <span className="block text-slate mt-1">Loading your digital products...</span>}
      {failed && (
        <span role="alert" className="block text-error mt-1">
          Could not load your products. <button type="button" className="underline cursor-pointer" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
        </span>
      )}
      {items && items.length === 0 && !value && <span className="block text-slate mt-1">You have no digital products yet. Create one first, then link it here.</span>}
    </label>
  );
}

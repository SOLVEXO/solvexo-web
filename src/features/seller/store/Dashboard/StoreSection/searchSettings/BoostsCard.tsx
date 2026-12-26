import { useState } from 'react';
import client from '@/api/client';
import { errorMessage } from '@/api/errorMessage';
import { Button, Card, Input } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';

export interface Boost { productId: string; terms: string[] }
interface Prod { _id: string; name: string }
const MAX_TERMS = 10;
const split = (text: string) => [...new Set(text.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))];

interface Props { storeId: string; saved: Boost[]; names: Record<string, string>; busy: boolean; onSave: (boosts: Boost[]) => void }

/** Search words per product: a boosted product is shown for those words, ahead of the other results, while it is in stock. */
export function BoostsCard({ storeId, saved, names, busy, onSave }: Props) {
  const toast = useToast();
  const [rows, setRows] = useState(() => saved.map((b) => ({ productId: b.productId, name: names[b.productId] ?? 'Deleted product', text: b.terms.join(', ') })));
  const [find, setFind] = useState({ q: '', results: [] as Prod[] });

  async function search(q: string) {
    setFind({ q, results: [] });
    if (q.trim().length < 2) return;
    try {
      const r = (await client.get(`/api/products/store-products/${storeId}`, { params: { search: q, limit: 6 } })) as { data?: { products?: Prod[] } };
      setFind((now) => (now.q === q ? { q, results: r?.data?.products ?? [] } : now));
    } catch (e) { toast.error(errorMessage(e)); }
  }
  const add = (p: Prod) => {
    if (!rows.some((r) => r.productId === p._id)) setRows([{ productId: p._id, name: p.name, text: '' }, ...rows]);
    setFind({ q: '', results: [] });
  };
  const tooMany = rows.some((r) => split(r.text).length > MAX_TERMS);

  return (
    <Card padding="md">
      <p className="mt-0 text-[13px] text-slate">Give a product up to {MAX_TERMS} search words, separated by commas. Shoppers who search one of them see it first, while it is in stock.</p>
      <Input label="Add a product (type to search)" value={find.q} onChange={(e) => void search(e.target.value)} />
      {find.results.map((r) => <button key={r._id} type="button" className="block text-left text-[13px] underline" onClick={() => add(r)}>{r.name}</button>)}
      <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
        {rows.map((r) => (
          <li key={r.productId} className="flex flex-col gap-2 rounded-lg border border-bone p-3">
            <Input label={r.name} placeholder="for example: gift, birthday" value={r.text}
              onChange={(e) => setRows(rows.map((x) => (x.productId === r.productId ? { ...x, text: e.target.value } : x)))} />
            {split(r.text).length > MAX_TERMS && <p role="alert" className="m-0 text-[12px] text-error">At most {MAX_TERMS} search words.</p>}
            <div><Button size="xs" variant="outline" aria-label={`Remove boost for ${r.name}`} onClick={() => setRows(rows.filter((x) => x.productId !== r.productId))}>Remove</Button></div>
          </li>
        ))}
      </ul>
      {rows.length === 0 && <p className="text-[13px] text-slate">No boosted products yet.</p>}
      <div className="mt-3"><Button loading={busy} disabled={tooMany} onClick={() => onSave(rows.map((r) => ({ productId: r.productId, terms: split(r.text) })))}>Save product boosts</Button></div>
    </Card>
  );
}

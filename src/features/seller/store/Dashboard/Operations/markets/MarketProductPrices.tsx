import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button, Input, Select } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { errorMessage } from '@/api/errorMessage';
import { currencySymbol, markAmount } from '@/utils/currency';
import { apiListMarketPrices, apiSetMarketPrice, apiRemoveMarketPrice, type SellerMarketPrice } from '@/api/services/marketsSeller';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { apiGetMyProductById, type ProductVariant } from '@/api/services/product';

const variantName = (v: ProductVariant) => (v.options ?? []).map(o => o.value).filter(Boolean).join(' / ') || v.sku || 'Variant';

/**
 * "Products & prices" of one market: a fixed price per product (or variant) in the market's own currency.
 * Buyers in this market who pay in its currency see exactly this number (no exchange rate, adjustment or rounding);
 * products without a price here use the market's pricing rule.
 */
export function MarketProductPrices({ storeId, marketId, currency }: { storeId: string; marketId: string; currency: string }) {
  const toast = useToast();
  const [rows, setRows] = useState<SellerMarketPrice[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [removing, setRemoving] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [results, setResults] = useState<PublicStoreProduct[]>([]);
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [variantId, setVariantId] = useState('');
  const [price, setPrice] = useState('');
  const [compareAt, setCompareAt] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiListMarketPrices(storeId, marketId)
      .then(r => { if (!cancelled) { setRows(r.data ?? []); setLoadError(null); } })
      .catch((e: unknown) => { if (!cancelled) { setRows([]); setLoadError(errorMessage(e, 'Could not load the market prices')); } });
    return () => { cancelled = true; };
  }, [storeId, marketId, tick]);

  // Product search (waits for a pause in typing).
  useEffect(() => {
    const q = search.trim();
    if (q.length < 2 || picked) return;
    let cancelled = false;
    const t = setTimeout(() => {
      apiGetPublicStoreProducts(storeId, { search: q, limit: 8 })
        .then(r => { if (!cancelled) setResults(r.data?.products ?? []); })
        .catch(() => { if (!cancelled) setResults([]); });
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [search, storeId, picked]);

  const retry = () => { setRows(null); setLoadError(null); setTick(n => n + 1); };

  const pick = (p: PublicStoreProduct) => {
    setPicked({ id: p._id, name: p.name });
    setResults([]);
    setVariantId('');
    setVariants([]);
    apiGetMyProductById(p._id).then(r => setVariants(r.data?.variants ?? [])).catch(() => setVariants([]));
  };
  const clearPick = () => { setPicked(null); setVariants([]); setVariantId(''); setSearch(''); setResults([]); };

  const save = async () => {
    setFormError(null);
    if (!picked) { setFormError('Choose a product first.'); return; }
    const fixed = Number(price);
    if (price.trim() === '' || !Number.isFinite(fixed) || fixed < 0) { setFormError('Enter the price for this market.'); return; }
    if (Math.round(fixed * 1000) / 1000 !== fixed) { setFormError('Use at most 3 decimal places.'); return; }
    let compare: number | null = null;
    if (compareAt.trim() !== '') {
      compare = Number(compareAt);
      if (!Number.isFinite(compare) || compare < 0) { setFormError('The compare-at price is not valid.'); return; }
      if (compare <= fixed) { setFormError('The compare-at price must be higher than the price.'); return; }
    }
    setSaving(true);
    try {
      await apiSetMarketPrice(storeId, marketId, { productId: picked.id, variantId: variantId || null, fixedPrice: fixed, compareAtPrice: compare });
      toast.success('Market price saved');
      clearPick(); setPrice(''); setCompareAt('');
      retry();
    } catch (e: unknown) {
      setFormError(errorMessage(e, 'Could not save the price'));
    } finally { setSaving(false); }
  };

  const remove = async (row: SellerMarketPrice) => {
    setRemoving(row.id);
    try {
      await apiRemoveMarketPrice(storeId, marketId, row.id);
      toast.success('Market price removed');
      retry();
    } catch (e: unknown) {
      toast.error(errorMessage(e, 'Could not remove the price'));
    } finally { setRemoving(null); }
  };

  const sym = currencySymbol(currency);

  return (
    <section aria-label="Products and prices" className="rounded-xl border border-bone p-4 flex flex-col gap-4">
      <div>
        <h4 className="text-[13px] font-bold text-carbon">Products &amp; prices</h4>
        <p className="text-[11.5px] text-slate mt-0.5">Set an exact price in {currency} for a product or one variant. Buyers paying in {currency} see this number as it is. Products without a price here follow the pricing rule above.</p>
      </div>

      {rows === null ? (
        <div role="status" aria-label="Loading prices" className="h-12 animate-pulse rounded-lg bg-mist" />
      ) : loadError ? (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-bone px-3 py-2.5 text-[12.5px] text-slate">
          <span>{loadError}</span><Button variant="outline" size="sm" onClick={retry}>Try again</Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="m-0 text-[12.5px] text-slate">No fixed prices yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-bone rounded-lg border border-bone p-0">
          {rows.map(r => (
            <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
              {r.image ? <img src={r.image} alt="" loading="lazy" className="size-9 rounded object-cover" /> : <div className="size-9 rounded bg-mist" aria-hidden="true" />}
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-[13px] font-medium text-carbon">{r.productName}</p>
                <p className="m-0 text-[11.5px] text-slate">{r.variantLabel ?? 'All variants'}</p>
              </div>
              <div className="text-right text-[13px] text-carbon">
                {markAmount(String(r.fixedPrice), currency)}
                {r.compareAtPrice != null && <span className="ml-1.5 text-[11.5px] text-slate line-through">{markAmount(String(r.compareAtPrice), currency)}</span>}
              </div>
              <button type="button" aria-label={`Remove price of ${r.productName}`} disabled={removing === r.id} onClick={() => void remove(r)}
                className="flex size-8 items-center justify-center rounded-md border-none bg-transparent cursor-pointer text-slate hover:bg-mist disabled:opacity-50"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-3 rounded-lg bg-mist/60 p-3">
        <p className="m-0 text-[12.5px] font-medium text-carbon">Add or change a price</p>
        {!picked ? (
          <div className="relative">
            <Input label="Product" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search your products (2 letters or more)" />
            {results.length > 0 && (
              <ul className="absolute z-10 mt-1 max-h-56 w-full list-none overflow-y-auto rounded-lg border border-bone bg-white p-1 shadow-sm">
                {results.map(p => (
                  <li key={p._id}>
                    <button type="button" onClick={() => pick(p)} className="w-full cursor-pointer rounded-md border-none bg-transparent px-2.5 py-2 text-left text-[13px] text-carbon hover:bg-mist">{p.name}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-bone bg-white px-3 py-2">
            <span className="truncate text-[13px] font-medium text-carbon">{picked.name}</span>
            <Button variant="outline" size="sm" onClick={clearPick}>Change</Button>
          </div>
        )}

        {picked && variants.length > 1 && (
          <Select label="Applies to" value={variantId} onChange={e => setVariantId(e.target.value)}>
            <option value="">All variants</option>
            {variants.map(v => <option key={v._id} value={v._id}>{variantName(v)}</option>)}
          </Select>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={`Price in ${currency}`} type="number" inputMode="decimal" min={0} value={price} onChange={e => setPrice(e.target.value)} leftAddon={sym} />
          <Input label="Compare-at price (optional)" type="number" inputMode="decimal" min={0} value={compareAt} onChange={e => setCompareAt(e.target.value)} leftAddon={sym} />
        </div>
        {formError && <p role="alert" className="m-0 text-[12px] text-red-600">{formError}</p>}
        <div><Button size="sm" onClick={() => void save()} loading={saving} disabled={!picked}>Save price</Button></div>
      </div>
    </section>
  );
}

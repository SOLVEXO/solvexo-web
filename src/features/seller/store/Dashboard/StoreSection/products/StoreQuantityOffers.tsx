import { useEffect, useState } from 'react';
import { Button, Toggle } from '@/components/comman/ui';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { useToast } from '@/contexts/ToastContext';
import { apiGetStoreQuantityOffer, apiSetStoreQuantityOffer } from '@/api/services/product';
import { apiListCollections, type CollectionData } from '@/api/services/collections';
import { QuantityTiersEditor, tierRowsError, tierRowsFrom, tierRowsPayload, type TierRow } from './QuantityTiersEditor';

/** Store-wide quantity offer ("any 2 items = 5% off"). A product's own offer (Edit product) wins over it. */
export default function StoreQuantityOffers() {
  const { storeId, store } = useStoreWorkspace();
  const toast = useToast();
  const [enabled, setEnabled] = useState(false);
  const [rows, setRows] = useState<TierRow[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [collections, setCollections] = useState<CollectionData[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saving, setSaving] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([apiGetStoreQuantityOffer(storeId), apiListCollections(storeId).catch(() => null)])
      .then(([offer, cols]) => {
        if (!live) return;
        setEnabled(!!offer.enabled); setRows(tierRowsFrom(offer.tiers)); setPicked(offer.collectionIds ?? []);
        setCollections(((cols as any)?.data ?? []).filter((c: CollectionData) => c.type === 'manual'));
        setState('ready');
      })
      .catch(() => { if (live) setState('error'); });
    return () => { live = false; };
  }, [storeId, tick]);

  const err = tierRowsError(rows);
  const save = async () => {
    if (err) { toast.error(err); return; }
    setSaving(true);
    try {
      await apiSetStoreQuantityOffer(storeId, { enabled, collectionIds: picked, tiers: tierRowsPayload(rows) });
      toast.success('Quantity offer saved');
    } catch (e: any) { toast.error(e?.response?.data?.message ?? 'Could not save'); }
    finally { setSaving(false); }
  };

  return (
    <>
      <StorePageHeader title="Quantity offers" subtitle="Give buyers a discount when they buy more of the same product." />
      <div className="px-4 lg:px-7 pt-5 pb-10 w-full space-y-5">
        {state === 'loading' && <p className="text-[13px] text-ash">Loading…</p>}
        {state === 'error' && (
          <div role="alert" className="rounded-[10px] border border-bone bg-white p-4 text-[13px]">
            Could not load. <button type="button" className="underline" onClick={() => { setState('loading'); setTick((n) => n + 1); }}>Try again</button>
          </div>
        )}
        {state === 'ready' && (
          <div className="bg-white border border-bone rounded-[10px] overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-bone">
              <div>
                <p className="text-[13px] font-semibold text-charcoal">Store-wide offer</p>
                <p className="text-[12px] text-ash">Applies to products that have no offer of their own. Not used on name-your-price or wholesale prices.</p>
              </div>
              <Toggle checked={enabled} onChange={setEnabled} />
            </div>
            <div className="px-5 py-4 space-y-4">
              <QuantityTiersEditor rows={rows} onChange={setRows} currency={store?.baseCurrency} />
              <div>
                <p className="text-[13px] font-semibold text-charcoal mb-1">Which products</p>
                <p className="text-[12px] text-ash mb-2">Leave all unticked to apply it to every product, or tick collections.</p>
                <div className="flex flex-wrap gap-2">
                  {collections.map((c) => {
                    const on = picked.includes(c._id);
                    return (
                      <button key={c._id} type="button" aria-pressed={on} onClick={() => setPicked(on ? picked.filter((x) => x !== c._id) : [...picked, c._id])}
                        className={`rounded-full border px-3 py-1 text-[12px] ${on ? 'border-charcoal bg-charcoal text-white' : 'border-bone bg-white text-charcoal'}`}>{c.name}</button>
                    );
                  })}
                  {collections.length === 0 && <span className="text-[12px] text-ash">No manual collections yet: the offer applies to every product.</span>}
                </div>
              </div>
              <Button type="button" onClick={save} disabled={saving || !!err}>{saving ? 'Saving…' : 'Save'}</Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

import { useState } from 'react';
import { Button, Card } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { posStore, type PosCatalogVariant } from '@/api/services/posStore';
import { ErrorLine } from '../pos/posCommon';
import { useApi } from '../pos/posHooks';
import { errText } from '../pos/posFormat';
import { SwitchRow } from '../pos/PosSwitchRow';
import { useOwnerPosFeatures } from '../pos/posCaps';

/** "Red / Large" from whatever shape the option values arrive in; the SKU when the product has no options. */
function variantName(v: PosCatalogVariant): string {
  const parts = (v.options ?? []).map((o) => (typeof o === 'string' ? o : (o as { value?: string } | null)?.value)).filter(Boolean);
  return parts.join(' / ') || v.sku || 'Default';
}

/** Till settings of a physical product (owner, on a plan with POS): sold by weight and in-store barcodes. Saved at once, not with the form. */
export function PosProductCard({ storeId, productId }: { storeId: string; productId: string }) {
  const { entitlements } = useStoreWorkspace();
  const { has } = useOwnerPosFeatures();
  const weight = has('variantWeightEdit');
  const barcodes = has('barcodeGenerate');
  if (!entitlements?.posAllowed?.allowed || (!weight && !barcodes)) return null;
  return <Body storeId={storeId} productId={productId} weight={weight} barcodes={barcodes} />;
}

function Body({ storeId, productId, weight, barcodes }: { storeId: string; productId: string; weight: boolean; barcodes: boolean }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posStore.catalogProduct(storeId, productId), `pos-product:${storeId}:${productId}`);
  const [busy, setBusy] = useState('');
  async function run(id: string, action: () => Promise<unknown>, done: string) {
    setBusy(id);
    try { await action(); toast.success(done); reload(); }
    catch (e) { toast.error(errText(e)); } finally { setBusy(''); }
  }
  return (
    <Card padding="md">
      <h3 className="m-0 mb-1 text-[14px] font-semibold text-carbon">Point of sale</h3>
      <p className="m-0 mb-3 text-[12px] text-slate">Saved as soon as you change it. A new barcode shows in the form above after you reload the page.</p>
      {error ? <ErrorLine message={error} onRetry={reload} /> : loading || !data ? <p className="m-0 text-[13px] text-slate">Loading...</p> : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {data.product.variants.map((v) => (
            <li key={v.id} className="flex flex-col gap-2 rounded-lg border border-silver/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-carbon">{variantName(v)}</span>
                {v.barcode
                  ? <span className="text-[12px] text-slate">Barcode {v.barcode}</span>
                  : barcodes && <Button type="button" size="xs" variant="outline" disabled={busy === v.id} aria-label={`Generate barcode for ${variantName(v)}`}
                    onClick={() => void run(v.id, () => posStore.generateBarcode(storeId, v.id), 'Barcode created')}>Generate barcode</Button>}
              </div>
              {weight && <SwitchRow label="Sold by weight (per kg)" hint={v.soldByWeight ? 'The price is the price of 1 kg.' : undefined} checked={v.soldByWeight} disabled={busy === v.id}
                onChange={(on) => void run(v.id, () => posStore.setSoldByWeight(storeId, productId, v.id, on), 'Saved')} />}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

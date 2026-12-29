import { useState, useEffect } from 'react';
import { CardError } from '@/components/comman/status/CardError';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Truck } from 'lucide-react';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { SkeletonBox, EmptyState, Badge } from '@/components/comman/ui';
import { Button } from '@/components/comman/ui/Button';
import { apiGetReorderSuggestions, type ReorderSuggestionGroup } from '@/api/services/product';

// Real replenishment view — every low/out-of-stock SKU grouped by whichever
// supplier it was last received from, so a seller generates ONE purchase
// order per supplier covering everything that's low, instead of hunting
// through the Inventory list SKU by SKU (the real Shopify/Zoho pattern).
/** Calendar date (YYYY-MM-DD) this many days from today. */
const dayFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

export default function ReorderSuggestions({ embedded = false }: { embedded?: boolean } = {}) {
  const { storeId } = useStoreWorkspace();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<ReorderSuggestionGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    apiGetReorderSuggestions(storeId).then(res => setGroups(res.data.groups)).catch(() => setFailed(true)).finally(() => setLoading(false));
  }, [storeId, attempt]);

  const createPoForGroup = (group: ReorderSuggestionGroup) => {
    navigate(`/store/${storeId}/purchase-orders/new`, {
      state: {
        supplierId: group.supplierId,
        supplierName: group.supplierId ? group.supplierName : '',
        // Delivery date = today + the supplier's usual lead time (the seller can change it on the order).
        expectedAt: group.leadTimeDays != null ? dayFromNow(group.leadTimeDays) : undefined,
        items: group.items.map(i => ({
          productId: i.productId, variantId: i.variantId, name: i.productName, image: i.image, sku: i.sku,
          // A sensible starting order quantity: bring stock back up to
          // 2x the reorder point — a real starting point the seller can
          // still edit before saving, never auto-submitted.
          quantityOrdered: i.suggestedQty ?? Math.max(1, i.reorderPoint * 2 - i.available),
        })),
      },
    });
  };

  return (
    <>
      {!embedded && <StorePageHeader title="Reorder Suggestions" subtitle="Every SKU running low, grouped by supplier." />}
      <div className={embedded ? 'px-4 lg:px-7 pt-4 pb-8 flex flex-col gap-4' : 'px-4 lg:px-7 pt-5 pb-8 flex flex-col gap-4'}>
        {loading ? (
          <div className="flex flex-col gap-2">{Array.from({ length: 3 }).map((_, i) => <SkeletonBox key={i} height={100} rounded="10px" />)}</div>
        ) : failed ? (
          <CardError what="Reorder suggestions" onRetry={() => { setFailed(false); setLoading(true); setAttempt(n => n + 1); }} />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={<Truck size={28} className="text-brand-orange opacity-55" />}
            title="Nothing needs reordering right now"
            description="Every SKU is above its reorder point."
          />
        ) : (
          groups.map(group => (
            <div key={group.supplierId ?? 'unassigned'} className="bg-white rounded-xl border border-bone overflow-hidden">
              <div className="px-4 py-4 flex flex-col gap-3 border-b border-bone bg-cream sm:flex-row sm:items-center sm:justify-between sm:py-3">
                <div className="min-w-0"><p className="m-0 text-[13px] pointer-coarse:text-[15px] font-bold text-charcoal">{group.supplierName}</p>
                  {(group.leadTimeDays != null || group.paymentTerms) && <p className="m-0 text-[11px] pointer-coarse:text-[13px] text-slate">{[group.leadTimeDays != null ? `Lead time ${group.leadTimeDays} day${group.leadTimeDays === 1 ? '' : 's'}` : null, group.paymentTerms].filter(Boolean).join(' · ')}</p>}</div>
                <Button size="xs" className="self-start sm:self-auto" variant="primary" onClick={() => createPoForGroup(group)}>Create Purchase Order</Button>
              </div>
              <div className="divide-y divide-bone">
                {group.items.map(item => (
                  <div key={item.variantId} className="flex items-center gap-3 px-4 py-3.5 sm:py-2.5">
                    <div className="w-9 h-9 rounded-lg bg-cream border border-bone shrink-0 overflow-hidden flex items-center justify-center">
                      {item.image ? <img src={item.image} alt="" className="w-full h-full object-cover" /> : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] pointer-coarse:text-[15px] font-semibold text-charcoal sm:truncate">{item.productName}</p>
                      <p className="text-[11px] pointer-coarse:text-[13px] text-slate">SKU: {item.sku}{item.suggestedQty ? ` · suggest ${item.suggestedQty}` : ''}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[12px] pointer-coarse:text-[15px] font-semibold text-charcoal">{item.available} left</p>
                      {item.daysOfStockLeft != null && (
                        <>
                          <Badge color={item.daysOfStockLeft <= 7 ? 'red' : 'orange'} size="sm">
                            <AlertTriangle size={9} className="inline mr-1" />
                            {item.urgent ? 'Order now · ' : ''}~{item.daysOfStockLeft}d left
                          </Badge>
                          <p
                            className="text-[9px] pointer-coarse:text-[11px] text-slate mt-0.5"
                            title={
                              item.forecastMethod === 'trend_seasonal'
                                ? 'Based on this SKU\'s sales trend and weekly pattern'
                                : 'Based on a simple recent-sales average — not enough history yet for a trend forecast'
                            }
                          >
                            {item.forecastMethod === 'trend_seasonal' ? 'Trend forecast' : 'Simple average'}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}

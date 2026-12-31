import { useState } from 'react';
import { Button, Card, Toggle } from '@/components/comman/ui';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { errorMessage } from '@/api/errorMessage';
import {
  apiGetProductPublishing, apiSetProductPublishing, CHANNEL_LABELS, FEED_CHANNELS, type FeedChannel,
} from '@/api/services/salesChannels';

/** Shopify "Publishing" card: which sales channels read this product. Each switch saves at once. */
export function PublishingCard({ storeId, productId, canEdit }: { storeId: string; productId: string; canEdit: boolean }) {
  const toast = useToast();
  const res = useKeyedLoad(() => apiGetProductPublishing(storeId, productId), `${storeId}:${productId}`);
  const [changed, setChanged] = useState<Partial<Record<FeedChannel, boolean>>>({});
  const [busy, setBusy] = useState<FeedChannel | null>(null);

  const toggle = async (channel: FeedChannel, published: boolean) => {
    setBusy(channel);
    try {
      await apiSetProductPublishing(storeId, [productId], [channel], published);
      setChanged(c => ({ ...c, [channel]: published }));
      toast.success(`${published ? 'Published to' : 'Removed from'} ${CHANNEL_LABELS[channel]}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  // Product feeds carry physical products only, so the card has nothing to offer for the others.
  if (res.data && !res.data.physical) return null;

  return (
    <Card padding="md">
      <h3 className="m-0 mb-1 text-[14px] font-bold text-charcoal">Publishing</h3>
      <p className="m-0 mb-3 text-[12px] text-slate">Sales channels whose product feed includes this product. It must also be Active.</p>
      {res.data?.active === false && <p className="m-0 mb-3 text-[12px] text-slate">This product is not Active, so no channel lists it.</p>}
      {!!res.data?.issues?.length && (
        <div role="status" className="mb-3 rounded-[8px] border border-error-border bg-error-bg px-3 py-2 text-[12px] text-error">
          <p className="m-0 font-semibold">Left out of the feeds until fixed:</p>
          <ul className="m-0 mt-1 list-disc pl-4">
            {res.data.issues.slice(0, 5).map(i => <li key={i.variantId}>{i.sku || 'Variant'}: {i.missing.join(', ')}</li>)}
          </ul>
          {res.data.issues.length > 5 && <p className="m-0 mt-1">and {res.data.issues.length - 5} more.</p>}
        </div>
      )}
      {res.error ? (
        <div role="alert" className="flex items-center gap-2 text-[12.5px] text-error">
          <span className="flex-1">{res.error}</span>
          <Button size="xs" variant="outline" onClick={res.retry}>Retry</Button>
        </div>
      ) : !res.data ? (
        <p className="m-0 text-[12.5px] text-slate">Loading…</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {FEED_CHANNELS.map(c => {
            const on = changed[c] ?? res.data!.channels[c];
            return (
              <li key={c} className="flex items-center justify-between gap-3 text-[13px] text-carbon">
                <span>{CHANNEL_LABELS[c]}</span>
                <Toggle checked={on} onChange={v => void toggle(c, v)} disabled={!canEdit || busy !== null} ariaLabel={`Publish to ${CHANNEL_LABELS[c]}`} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

import { useState } from 'react';
import { getStoreLiveUrl } from '@/utils/storefrontUrl';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { useToast } from '@/contexts/ToastContext';
import { Button, Card } from '@/components/comman/ui';

/** A booking button / box the seller can put on any other website (an iframe of the booking page without the store header and footer). */
export function BookingWidgetCard() {
  const { store } = useStoreWorkspace();
  const toast = useToast();
  const [height, setHeight] = useState(760);
  const url = store ? getStoreLiveUrl(store, '/book?embed=1') : '';
  const link = store ? getStoreLiveUrl(store, '/book') : '';
  const code = `<iframe src="${url}" title="Book an appointment" width="100%" height="${height}" style="border:0;max-width:720px" loading="lazy"></iframe>`;
  const copy = async (text: string, ok: string) => { try { await navigator.clipboard.writeText(text); toast.success(ok); } catch { toast.error('Could not copy. Select the text and copy it yourself.'); } };
  if (!url) return null;
  return (
    <Card padding="md" className="flex flex-col gap-3">
      <div>
        <p className="m-0 text-[14px] font-semibold text-carbon">Booking on another website</p>
        <p className="m-0 mt-1 text-[12.5px] text-slate">Paste this code into your own website (WordPress, Wix, any page that accepts HTML) to show your booking form there. Clients who book without an account can finish inside it. Card services ask the client to sign in to the store, so for those use a link to your booking page.</p>
      </div>
      <textarea readOnly aria-label="Embed code" value={code} rows={4} onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg border border-bone bg-white p-2 font-mono text-[12px]" />
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-[12.5px]">Height (px)
          <input type="number" min={400} max={2000} value={height} onChange={(e) => setHeight(Math.min(2000, Math.max(400, Number(e.target.value) || 760)))} className="h-8 w-24 rounded-lg border border-bone px-2 text-[13px]" />
        </label>
        <Button size="sm" onClick={() => void copy(code, 'Embed code copied')}>Copy code</Button>
        <Button size="sm" variant="outline" onClick={() => void copy(link, 'Booking page link copied')}>Copy page link</Button>
      </div>
    </Card>
  );
}

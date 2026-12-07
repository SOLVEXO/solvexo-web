import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiApplyBookingStarter, apiListBookingStarters } from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Button, Card } from '@/components/comman/ui';

/**
 * One-click starting points (salon, clinic, tutor...). They only add ordinary services as DRAFTS: the seller changes the prices and
 * hours, adds the address and publishes when ready. Nothing goes live by itself, and nothing here is locked.
 */
export function StarterSetup({ storeId, onApplied, compact }: { storeId: string; onApplied: () => void; compact?: boolean }) {
  const toast = useToast();
  const load = useKeyedLoad(() => apiListBookingStarters(storeId), `booking-starters:${storeId}`);
  const [busy, setBusy] = useState('');
  const [open, setOpen] = useState(!compact);

  async function apply(key: string, label: string) {
    setBusy(key);
    try {
      const r = await apiApplyBookingStarter(storeId, key);
      toast.success(r.created.length ? `${label}: ${r.created.length} service${r.created.length === 1 ? '' : 's'} added as drafts. Check the prices, then set them Active.` : 'Nothing new to add: you already have these services.');
      onApplied();
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(''); }
  }

  if (compact && !open) return <div><Button size="sm" variant="outline" onClick={() => setOpen(true)}>Add a ready-made setup</Button></div>;
  if (load.error || !load.data?.length) return null;
  return (
    <Card className="flex w-full flex-col gap-3 p-4">
      <div>
        <h3 className="m-0 text-[15px] font-semibold text-carbon">Start from a ready-made setup</h3>
        <p className="m-0 mt-1 text-[12px] text-slate">Pick your kind of business. We add a few example services with weekly hours so you do not start from an empty page. They come in as drafts paid at the appointment: change anything, delete what you do not need, and set a service Active when it is ready. Prices are only examples.</p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3">
        {load.data.map((s) => (
          <div key={s.key} className="flex flex-col gap-2 rounded-xl border border-bone p-3">
            <b className="text-[13px] text-carbon">{s.label}</b>
            <span className="text-[12px] text-slate">{s.services.join(' · ')}</span>
            <Button size="sm" variant="outline" loading={busy === s.key} disabled={!!busy} onClick={() => void apply(s.key, s.label)}>Use this</Button>
          </div>
        ))}
      </div>
    </Card>
  );
}

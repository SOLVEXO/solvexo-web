import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiSaveBookingSettings } from '@/api/services/bookings';
import { apiGetSmsGateway } from '@/api/services/marketingMessaging';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Button, Card } from '@/components/comman/ui';

/** Send the appointment reminder as an SMS too. It goes through the store's OWN SMS gateway (set up under Marketing), so the SMS cost is the seller's. */
export function SmsReminderCard({ storeId, initial }: { storeId: string; initial: boolean }) {
  const toast = useToast();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  // A person without marketing access cannot read the gateway: then we simply do not claim to know its state.
  const gw = useKeyedLoad(() => apiGetSmsGateway(storeId).catch(() => null), `bk-sms-gw:${storeId}`);
  const ready = gw.data ? gw.data.enabled && gw.data.verified : null;
  async function save() {
    setBusy(true);
    try { await apiSaveBookingSettings(storeId, { smsReminders: on }); toast.success('Saved'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h3 className="m-0 text-[15px] font-semibold text-carbon">SMS reminders</h3>
        <p className="m-0 mt-1 text-[12px] text-slate">Also text the client a short reminder before the appointment (on top of the email). It is sent from your own SMS gateway, so the SMS cost is yours. It only goes to clients who left a phone number.</p>
      </div>
      <div className="flex items-start gap-2 text-[13px]">
        <input id="bk-sms" type="checkbox" className="mt-0.5" checked={on} onChange={(e) => setOn(e.target.checked)} />
        <label htmlFor="bk-sms"><b>Send SMS reminders</b></label>
      </div>
      {ready === false && <p role="status" className="m-0 rounded-lg bg-amber-50 p-2 text-[12px] text-amber-800">Your SMS gateway is not set up or not switched on yet, so nothing will be sent. Set it up under Marketing, then test it.</p>}
      {ready === true && <p className="m-0 text-[12px] text-green-700">Your SMS gateway is connected.</p>}
      <div><Button size="sm" loading={busy} disabled={on === initial} onClick={() => void save()}>Save</Button></div>
    </Card>
  );
}

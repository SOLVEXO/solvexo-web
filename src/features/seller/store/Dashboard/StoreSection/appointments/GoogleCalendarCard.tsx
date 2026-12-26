import { inStoreZone } from '@/utils/storeTimeZone';
import { useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import {
  apiConnectGoogleCalendar, apiDisconnectGoogleCalendar, apiGetGoogleCalendar, apiUpdateGoogleCalendar, type GoogleCalendarStatus,
} from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Button, Card } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';

const REASONS: Record<string, string> = {
  expired: 'The connection took too long. Please try again.',
  denied: 'Google access was not allowed. Please try again and tick the calendar permission.',
  no_refresh: 'Google did not give long-term access. Remove Solvexo at myaccount.google.com/permissions, then try again.',
  scope: 'The calendar permission was not ticked. Please try again and allow it.',
  failed: 'Could not connect. Please try again.',
};

/** Links the seller's Google Calendar: appointments appear in it, busy times there are not offered to clients, and video appointments get a Meet link. */
export function GoogleCalendarCard({ storeId }: { storeId: string }) {
  const toast = useToast();
  const load = useKeyedLoad<GoogleCalendarStatus>(() => apiGetGoogleCalendar(storeId), `gcal:${storeId}`);
  const [busy, setBusy] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const s = load.data;

  // Back from Google: ?google=connected / ?google=error&reason=...
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const g = q.get('google');
    if (!g) return;
    if (g === 'connected') toast.success('Google Calendar connected');
    else toast.error(REASONS[q.get('reason') ?? ''] ?? REASONS.failed);
    q.delete('google'); q.delete('reason');
    const rest = q.toString();
    window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function connect() {
    setBusy(true);
    try { window.location.href = (await apiConnectGoogleCalendar(storeId)).url; } catch (e) { toast.error(errorMessage(e)); setBusy(false); }
  }
  async function toggle(patch: { blockBusy?: boolean; createMeet?: boolean }) {
    try { await apiUpdateGoogleCalendar(storeId, patch); load.retry(); } catch (e) { toast.error(errorMessage(e)); }
  }
  async function disconnect() {
    setBusy(true);
    try { await apiDisconnectGoogleCalendar(storeId); toast.success('Google Calendar disconnected'); setConfirmOff(false); load.retry(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h3 className="m-0 text-[15px] font-semibold text-carbon">Google Calendar</h3>
        <p className="m-0 mt-1 text-[12px] text-slate">Your confirmed appointments appear in your Google Calendar and move or disappear with the booking. A time that is busy in your calendar is not offered to clients. Video appointments get a Google Meet link.</p>
      </div>
      {load.error ? <p role="alert" className="m-0 text-[13px] text-error">{load.error} <button className="underline" onClick={load.retry}>Retry</button></p>
        : !s ? <p className="m-0 text-[13px] text-slate">Loading…</p>
        : !s.configured ? <p className="m-0 rounded-lg bg-amber-50 p-2 text-[12px] text-amber-800">Google Calendar is not switched on for this platform yet.</p>
        : !s.connected ? <div><Button size="sm" loading={busy} onClick={() => void connect()}>Connect Google Calendar</Button></div>
        : (
          <>
            {s.status === 'error'
              ? <p role="alert" className="m-0 rounded-lg bg-red-50 p-2 text-[12px] text-red-800">{s.lastError ?? 'Google no longer lets Solvexo use your calendar.'} <button className="underline" onClick={() => void connect()}>Connect again</button></p>
              : <p className="m-0 text-[12px] text-green-700">Connected{s.connectedAt ? ` on ${new Date(s.connectedAt).toLocaleDateString(undefined, inStoreZone(s.connectedAt))}` : ''}.{s.lastError ? <span className="text-slate"> Last problem: {s.lastError}</span> : null}</p>}
            <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" className="mt-0.5" checked={s.blockBusy} onChange={(e) => void toggle({ blockBusy: e.target.checked })} />
              <span><b>Do not offer times that are busy in my calendar</b><br /><span className="text-[12px] text-slate">Applies to the whole store. If you have staff with their own diaries, switch this off.</span></span></label>
            <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" className="mt-0.5" checked={s.createMeet} onChange={(e) => void toggle({ createMeet: e.target.checked })} />
              <span><b>Add a Google Meet link to video appointments</b><br /><span className="text-[12px] text-slate">The client gets it in the confirmation e-mail. A link you typed yourself is never replaced.</span></span></label>
            <div><Button size="sm" variant="outline" onClick={() => setConfirmOff(true)}>Disconnect</Button></div>
          </>
        )}
      {confirmOff && (
        <Modal title="Disconnect Google Calendar?" onClose={() => setConfirmOff(false)} width={420}
          footer={<><Button size="sm" variant="outline" onClick={() => setConfirmOff(false)}>Back</Button><Button size="sm" loading={busy} onClick={() => void disconnect()}>Disconnect</Button></>}>
          <p className="m-0 text-[13px]">Solvexo stops adding appointments to your calendar and stops reading it. Events already in your calendar stay there, and your bookings are not touched.</p>
        </Modal>
      )}
    </Card>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiManageCancelBooking, apiManageGetBooking, apiManageRescheduleBooking, type ManagedBooking } from '@/api/services/bookings';
import { downloadIcs, googleCalendarUrl, type CalendarEvent } from '@/utils/calendarLinks';
import { ReschedulePicker } from './ReschedulePicker';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const btn = 'rounded-lg border px-4 py-2 text-sm disabled:opacity-50';
const LOCATION: Record<string, string> = { virtual: 'Online (video call)', in_person: 'At the store', customer_address: 'At your address' };

export function calendarEventOf(b: { serviceName: string; storeName?: string; date: string; startTime: string; endTime: string; timeZone?: string | null; locationType?: string; meetingLink?: string | null }): CalendarEvent {
  return {
    title: b.storeName ? `${b.serviceName} (${b.storeName})` : b.serviceName,
    date: b.date.slice(0, 10), startTime: b.startTime, endTime: b.endTime, timeZone: b.timeZone ?? null,
    location: b.locationType ? LOCATION[b.locationType] : undefined,
    details: b.meetingLink ? `Video link: ${b.meetingLink}` : undefined,
  };
}

export function AddToCalendar({ event, uid }: { event: CalendarEvent; uid: string }) {
  return (
    <span className="flex flex-wrap gap-2">
      <a className={btn} style={border} href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer">Google Calendar</a>
      <button type="button" className={btn} style={border} onClick={() => downloadIcs(event, uid)}>Apple / Outlook (.ics)</button>
    </span>
  );
}

/** The page behind the "Manage my appointment" link in the booking email: works without logging in. */
export function ManageBookingPanel({ token }: { token: string }) {
  const [b, setB] = useState<ManagedBooking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [moving, setMoving] = useState(false);
  const [pick, setPick] = useState<{ date: string; startTime: string } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    apiManageGetBooking(token).then((r) => { setB(r); setError(null); }).catch((e) => setError(errorMessage(e, 'This link is not valid any more.')));
  }, [token]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load only sets state after the request answers
  useEffect(() => { load(); }, [load]);

  if (error) return <p role="alert" className="mb-6 rounded-lg border px-4 py-3 text-sm" style={border}>{error}</p>;
  if (!b) return <p className="mb-6 text-sm opacity-70">Loading your appointment…</p>;

  const live = ['confirmed', 'pending_payment'].includes(b.status);
  const label = b.status.replace(/_/g, ' ');

  async function move() {
    if (!pick) return;
    setBusy(true);
    try { await apiManageRescheduleBooking(token, pick); setMessage({ ok: true, text: `Moved to ${pick.date} at ${pick.startTime}.` }); setMoving(false); setPick(null); load(); }
    catch (e) { setMessage({ ok: false, text: errorMessage(e, 'Could not move this appointment.') }); } finally { setBusy(false); }
  }
  async function cancel() {
    setBusy(true);
    try { await apiManageCancelBooking(token); setMessage({ ok: true, text: 'Your appointment was cancelled.' }); setConfirmCancel(false); load(); }
    catch (e) { setMessage({ ok: false, text: errorMessage(e, 'Could not cancel this appointment.') }); } finally { setBusy(false); }
  }

  return (
    <section className="mb-8 rounded-xl border p-4" style={border} aria-label="Your appointment">
      <h2 className="m-0 mb-1 text-lg font-semibold">Your appointment</h2>
      <p className="m-0 text-sm"><b><bdi>{b.serviceName}</bdi></b>{b.providerName && <> with <bdi>{b.providerName}</bdi></>} · {new Date(b.date).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })} · {b.startTime}-{b.endTime}</p>
      <p className="m-0 mt-1 text-sm opacity-80">{LOCATION[b.locationType]} · status: {label}{b.balanceDue > 0 ? ` · ${b.currency} ${b.balanceDue} to pay at the appointment` : ''}</p>
      {b.meetingLink && live && <p className="m-0 mt-1 text-sm"><a href={b.meetingLink} target="_blank" rel="noopener noreferrer nofollow">Join the video call</a></p>}
      {message && <p role={message.ok ? 'status' : 'alert'} className="mt-3 mb-0 rounded-lg border px-3 py-2 text-sm" style={border}>{message.text}</p>}

      {live && (
        <div className="mt-3 flex flex-col gap-3">
          <AddToCalendar event={calendarEventOf(b)} uid={b.id} />
          {b.canChange ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} style={border} onClick={() => { setMoving(!moving); setConfirmCancel(false); }}>Change time</button>
              <button type="button" className={btn} style={border} onClick={() => { setConfirmCancel(!confirmCancel); setMoving(false); }}>Cancel appointment</button>
            </div>
          ) : <p className="m-0 text-sm opacity-70">Changes are possible up to {b.cancellationWindowHours} hours before the appointment. Please contact the store.</p>}
          {moving && (
            <div className="border-t pt-3" style={border}>
              <ReschedulePicker storeId={b.storeId} serviceId={b.serviceId} onChange={setPick} />
              <button type="button" className={btn + ' mt-3'} style={{ ...border, borderColor: 'currentColor' }} disabled={!pick || busy} onClick={() => void move()}>Move my appointment</button>
            </div>
          )}
          {confirmCancel && (
            <div className="border-t pt-3 text-sm" style={border}>
              <p className="m-0 mb-2">Cancel this appointment? The time becomes free for others.</p>
              <button type="button" className={btn} style={{ ...border, borderColor: 'currentColor' }} disabled={busy} onClick={() => void cancel()}>Yes, cancel it</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiManageCancelBooking, apiManageGetBooking, apiManageRescheduleBooking, type ManagedBooking } from '@/api/services/bookings';
import { downloadIcs, googleCalendarUrl, type CalendarEvent } from '@/utils/calendarLinks';
import { ReschedulePicker } from './ReschedulePicker';
import { DepartureReschedulePicker } from './DepartureReschedulePicker';
import { ReviewForm } from './ReviewForm';
import { BookingPaymentPanel } from './BookingPaymentPanel';
import { JobTracker } from './JobTracker';
import { QuoteViewPanel, isQuoteToken } from './QuotePanels';
import { SharePaymentsPanel, SharePayerPanel, isShareToken } from './SharePayments';
import { ts, tsNodes } from '@/utils/tStatic';
import { money, statusLabel } from '@/features/storefront-themes/core/booking/bookingUi';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const btn = 'rounded-lg border px-4 py-2 text-sm disabled:opacity-50';
const LOCATION: Record<string, string> = {
  get virtual() { return ts('bkx.loc_video', 'Online (video call)'); },
  get in_person() { return ts('bkx.loc_store', 'At the store'); },
  get customer_address() { return ts('bkx.loc_address', 'At your address'); },
};

export function calendarEventOf(b: { serviceName: string; storeName?: string; date: string; startTime: string; endTime: string; timeZone?: string | null; locationType?: string; meetingLink?: string | null }): CalendarEvent {
  return {
    title: b.storeName ? `${b.serviceName} (${b.storeName})` : b.serviceName,
    date: b.date.slice(0, 10), startTime: b.startTime, endTime: b.endTime, timeZone: b.timeZone ?? null,
    location: b.locationType ? LOCATION[b.locationType] : undefined,
    details: b.meetingLink ? ts('bkx.video_link', 'Video link: {{url}}', { url: b.meetingLink }) : undefined,
  };
}

export function AddToCalendar({ event, uid }: { event: CalendarEvent; uid: string }) {
  return (
    <span className="flex flex-wrap gap-2">
      <a className={btn} style={border} href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer">{ts('bkx.cal_google', 'Google Calendar')}</a>
      <button type="button" className={btn} style={border} onClick={() => downloadIcs(event, uid)}>{ts('bkx.cal_ics', 'Apple / Outlook (.ics)')}</button>
    </span>
  );
}

/** The page behind the "Manage my appointment" link in the booking email: works without logging in. */
export function ManageBookingPanel({ token }: { token: string }) {
  if (isQuoteToken(token)) return <QuoteViewPanel token={token} />;
  return isShareToken(token) ? <SharePayerPanel shareToken={token} /> : <ManageBookingInner token={token} />;
}

function ManageBookingInner({ token }: { token: string }) {
  const [b, setB] = useState<ManagedBooking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [moving, setMoving] = useState(false);
  const [pick, setPick] = useState<{ date: string; startTime: string } | null>(null);
  const [depPick, setDepPick] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    apiManageGetBooking(token).then((r) => { setB(r); setError(null); }).catch((e) => setError(errorMessage(e, ts('bkx.link_invalid', 'This link is not valid any more.'))));
  }, [token]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load only sets state after the request answers
  useEffect(() => { load(); }, [load]);

  if (error) return <p role="alert" className="mb-6 rounded-lg border px-4 py-3 text-sm" style={border}>{error}</p>;
  if (!b) return <p className="mb-6 text-sm opacity-70">{ts('bkx.loading_appt', 'Loading your appointment…')}</p>;

  const live = ['confirmed', 'pending_payment'].includes(b.status);
  const label = statusLabel(b.status);

  async function move() {
    if (!pick && !depPick) return;
    setBusy(true);
    try { await apiManageRescheduleBooking(token, depPick ? { departureId: depPick } : pick!); setMessage({ ok: true, text: depPick ? ts('bkx.moved_date', 'Your booking was moved to the new date.') : ts('bkx.moved_short', 'Moved to {{date}} at {{time}}.', { date: pick!.date, time: pick!.startTime }) }); setDepPick(null); setMoving(false); setPick(null); load(); }
    catch (e) { setMessage({ ok: false, text: errorMessage(e, ts('bkx.err_move', 'Could not move this appointment.')) }); } finally { setBusy(false); }
  }
  async function cancel() {
    setBusy(true);
    try { await apiManageCancelBooking(token); setMessage({ ok: true, text: ts('bkx.cancelled_ok', 'Your appointment was cancelled.') }); setConfirmCancel(false); load(); }
    catch (e) { setMessage({ ok: false, text: errorMessage(e, ts('bkx.err_cancel_appt', 'Could not cancel this appointment.')) }); } finally { setBusy(false); }
  }

  return (
    <section className="mb-8 rounded-xl border p-4" style={border} aria-label={ts('bkx.your_appt', 'Your appointment')}>
      <h2 className="m-0 mb-1 text-lg font-semibold">{ts('bkx.your_appt', 'Your appointment')}</h2>
      <p className="m-0 text-sm"><b><bdi>{b.serviceName}</bdi></b>{b.providerName && <> {tsNodes('bkx.with_name', 'with {{name}}', { name: <bdi>{b.providerName}</bdi> })}</>} · {new Date(b.date).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })} · {b.startTime}-{b.endTime}</p>
      <p className="m-0 mt-1 text-sm opacity-80">{LOCATION[b.locationType]} · {ts('bkx.status_word', 'status: {{status}}', { status: label })}{b.balanceDue > 0 && b.status !== 'pending_payment' && !(b.payments ?? []).some((p) => p.kind === 'balance' && p.status !== 'void') ? ` · ${ts('bkx.balance_due', '{{amount}} to pay at the appointment', { amount: money(b.balanceDue, b.currency) })}` : ''}</p>
      {b.checkInCode && (
        <p className="m-0 mt-3 rounded-lg border p-3 text-sm" style={border}>
          {ts('bkx.checkin_code', 'Show this code when you arrive')}: <b className="font-mono text-base tracking-wider" dir="ltr">{b.checkInCode}</b>
          {b.checkedInAt && <span className="ms-2 opacity-70">({ts('bkx.checked_in', 'checked in')})</span>}
        </p>
      )}
      {b.locationType === 'customer_address' && b.arrivalWindowEnd && live && <p className="m-0 mt-1 text-sm">{ts('bkj.window', 'Arrival: between {{from}} and {{to}}', { from: b.startTime, to: b.arrivalWindowEnd })}</p>}
      {b.locationType === 'customer_address' && b.status !== 'cancelled' && b.status !== 'cancelled_by_seller' && <JobTracker token={token} />}
      {b.meetingLink && live && <p className="m-0 mt-1 text-sm"><a href={b.meetingLink} target="_blank" rel="noopener noreferrer nofollow">{ts('bkx.join_call', 'Join the video call')}</a></p>}
      {live && b.payments && b.payments.length > 0 && <BookingPaymentPanel token={token} payments={b.payments} currency={b.currency} holdExpiresAt={b.holdExpiresAt} onChanged={load} />}
      {['confirmed', 'completed'].includes(b.status) && b.balanceDue > 0 && <SharePaymentsPanel token={token} payments={b.payments ?? []} balanceDue={b.balanceDue} currency={b.currency} onChanged={load} />}
      {(b.refundDue ?? 0) > 0 && <p role="status" className="mt-3 mb-0 rounded-lg border px-3 py-2 text-sm" style={border}>{ts('bkp.refund_due', 'The store owes you a refund of {{amount}} and will send it to you.', { amount: money(b.refundDue ?? 0, b.currency) })}</p>}
      {message && <p role={message.ok ? 'status' : 'alert'} className="mt-3 mb-0 rounded-lg border px-3 py-2 text-sm" style={border}>{message.text}</p>}

      {b.status === 'completed' && <ReviewForm token={token} />}

      {live && (
        <div className="mt-3 flex flex-col gap-3">
          <AddToCalendar event={calendarEventOf(b)} uid={b.id} />
          {b.canChange ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} style={border} onClick={() => { setMoving(!moving); setConfirmCancel(false); }}>{ts('bkx.change_time', 'Change time')}</button>
              <button type="button" className={btn} style={border} onClick={() => { setConfirmCancel(!confirmCancel); setMoving(false); }}>{ts('bkx.cancel_appt', 'Cancel appointment')}</button>
            </div>
          ) : <p className="m-0 text-sm opacity-70">{ts('bkx.changes_window', 'Changes are possible up to {{n}} hours before the appointment. Please contact the store.', { n: b.cancellationWindowHours })}</p>}
          {moving && (
            <div className="border-t pt-3" style={border}>
              {b.departureId ? <DepartureReschedulePicker storeId={b.storeId} serviceId={b.serviceId} currentId={b.departureId} currency={b.currency} onChange={setDepPick} /> : <ReschedulePicker storeId={b.storeId} serviceId={b.serviceId} onChange={setPick} />}
              <button type="button" className={btn + ' mt-3'} style={{ ...border, borderColor: 'currentColor' }} disabled={(!pick && !depPick) || busy} onClick={() => void move()}>{ts('bkx.move_btn', 'Move my appointment')}</button>
            </div>
          )}
          {confirmCancel && (
            <div className="border-t pt-3 text-sm" style={border}>
              <p className="m-0 mb-2">{ts('bkx.cancel_q', 'Cancel this appointment? The time becomes free for others.')}</p>
              <button type="button" className={btn} style={{ ...border, borderColor: 'currentColor' }} disabled={busy} onClick={() => void cancel()}>{ts('bkx.yes_cancel', 'Yes, cancel it')}</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

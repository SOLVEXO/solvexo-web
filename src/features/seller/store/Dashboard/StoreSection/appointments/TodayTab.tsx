import { useCallback, useEffect, useState } from 'react';
import { MapPin, Phone, MessageCircle, Video } from 'lucide-react';
import { errorMessage } from '@/api/errorMessage';
import { apiCompleteBooking, apiListSellerBookings, type BookingRow } from '@/api/services/bookings';
import { Badge, Button } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { CheckInBox } from './CheckInBox';
import { JobModal, JOB_STEPS } from './JobModal';

/** Local calendar day as YYYY-MM-DD (the phone's own day, which is the staff member's day). */
export function localDay(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

/** Digits only, for tel: and wa.me links. */
export function dialDigits(phone?: string | null): string { return String(phone ?? '').replace(/[^\d]/g, ''); }

const DONE = ['completed', 'cancelled_by_buyer', 'cancelled_by_seller', 'no_show'];
const COLOR: Record<string, 'gray' | 'green' | 'orange' | 'red'> = { confirmed: 'green', completed: 'gray', pending_payment: 'orange', no_show: 'red', cancelled_by_buyer: 'red', cancelled_by_seller: 'red' };

/**
 * "Today": built for a phone in the hand of a staff member on the move. Big cards for today's jobs in time order with one-tap call, WhatsApp, map,
 * the job steps and "Done". A staff member sees only the bookings assigned to them (the server pins the list); the owner sees all.
 */
export function TodayTab({ storeId }: { storeId: string }) {
  const toast = useToast();
  const [rows, setRows] = useState<BookingRow[] | null>(null);
  const [err, setErr] = useState('');
  const [jobFor, setJobFor] = useState<BookingRow | null>(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(() => {
    const day = localDay();
    apiListSellerBookings(storeId, { from: day, to: day, limit: 100 })
      .then((r) => { setRows([...r.bookings].sort((a, b) => a.startTime.localeCompare(b.startTime))); setErr(''); })
      .catch((e) => { setErr(errorMessage(e)); setRows((old) => old ?? []); });
  }, [storeId]);
  useEffect(() => { load(); const t = window.setInterval(load, 60_000); return () => window.clearInterval(t); }, [load]);

  async function complete(b: BookingRow) {
    setBusy(b._id);
    try { await apiCompleteBooking(storeId, b._id); toast.success('Marked as done'); load(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(''); }
  }

  const open = (rows ?? []).filter((b) => !DONE.includes(b.status));
  const finished = (rows ?? []).filter((b) => DONE.includes(b.status));

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-3">
      <CheckInBox storeId={storeId} onChanged={load} />
      {err && <p role="alert" className="m-0 text-[13px] text-red-600">{err} <Button size="xs" variant="outline" onClick={load}>Retry</Button></p>}
      {rows === null && <p className="m-0 text-[14px] text-slate">Loading today…</p>}
      {rows && !rows.length && !err && <p className="m-0 rounded-xl border border-bone p-4 text-center text-[14px] text-slate">Nothing booked for today.</p>}
      {open.map((b) => <Card key={b._id} b={b} busy={busy === b._id} onJob={() => setJobFor(b)} onDone={() => void complete(b)} />)}
      {finished.length > 0 && <h3 className="m-0 mt-2 text-[13px] font-semibold text-slate">Finished or cancelled ({finished.length})</h3>}
      {finished.map((b) => <Card key={b._id} b={b} muted busy={false} onJob={() => setJobFor(b)} onDone={() => undefined} />)}
      {jobFor && <JobModal storeId={storeId} booking={jobFor} onClose={() => setJobFor(null)} onChanged={load} />}
    </div>
  );
}

function Card({ b, muted, busy, onJob, onDone }: { b: BookingRow; muted?: boolean; busy: boolean; onJob: () => void; onDone: () => void }) {
  const phone = b.buyer?.phone ?? '';
  const digits = dialDigits(phone);
  const addr = (b as BookingRow & { serviceAddress?: { addressLine1?: string; city?: string } }).serviceAddress;
  const where = b.locationType === 'customer_address' && addr?.addressLine1 ? [addr.addressLine1, addr.city].filter(Boolean).join(', ') : '';
  const job = (b as BookingRow & { jobStatus?: string }).jobStatus;
  const step = JOB_STEPS.find((s) => s.id === job);
  const canWork = !muted && b.locationType === 'customer_address';
  const linkCls = 'inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-bone px-3 text-[14px] font-medium text-ink no-underline';
  return (
    <article className={'flex flex-col gap-2 rounded-2xl border border-bone bg-white p-4 ' + (muted ? 'opacity-70' : '')} aria-label={b.serviceName + ' at ' + b.startTime}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="m-0 text-[22px] font-bold leading-tight">{b.startTime}<span className="text-[14px] font-medium text-slate"> – {b.endTime}</span></p>
          <p className="m-0 text-[15px] font-semibold">{b.serviceName}</p>
          <p className="m-0 text-[14px] text-slate">{b.buyer?.name || 'Customer'}{b.partySize && b.partySize > 1 ? ' · ' + b.partySize + ' people' : ''}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge color={COLOR[b.status] ?? 'gray'}>{b.status.replace(/_/g, ' ')}</Badge>
          {step && <Badge color="orange">{step.label}</Badge>}
        </div>
      </div>
      {where && <p className="m-0 flex items-start gap-1.5 text-[14px]"><MapPin size={16} className="mt-0.5 shrink-0" />{where}</p>}
      {b.buyerNote && <p className="m-0 rounded-lg bg-bone/50 p-2 text-[13px]">{b.buyerNote}</p>}
      {!!b.balanceDue && b.balanceDue > 0 && !muted && <p className="m-0 text-[13px] font-semibold text-orange-700">To collect: {b.currency} {b.balanceDue}</p>}
      {!muted && (
        <div className="flex flex-wrap gap-2">
          {digits && <a className={linkCls} href={'tel:+' + digits}><Phone size={16} />Call</a>}
          {digits && <a className={linkCls} href={'https://wa.me/' + digits} target="_blank" rel="noreferrer"><MessageCircle size={16} />WhatsApp</a>}
          {where && <a className={linkCls} href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(where)} target="_blank" rel="noreferrer"><MapPin size={16} />Map</a>}
          {b.meetingLink && <a className={linkCls} href={b.meetingLink} target="_blank" rel="noreferrer"><Video size={16} />Join</a>}
        </div>
      )}
      {!muted && (
        <div className="flex gap-2">
          {canWork && <Button className="min-h-[44px] flex-1" variant="outline" onClick={onJob}>{step ? 'Job: ' + step.label : 'Start job'}</Button>}
          <Button className="min-h-[44px] flex-1" loading={busy} disabled={b.status !== 'confirmed'} onClick={onDone}>Done</Button>
        </div>
      )}
    </article>
  );
}
